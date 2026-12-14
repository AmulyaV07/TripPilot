// Starts the API, preparing the database first when one is configured.
import { spawn } from "node:child_process";
import "dotenv/config";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      // Windows can only start npx.cmd through a shell.
      shell: process.platform === "win32",
    });
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`)),
    );
    child.on("error", reject);
  });
}

if (process.env.DATABASE_URL) {
  console.log("Preparing the database (prisma generate + db push)...");
  const schema = ["--schema", "backend/prisma/schema.prisma"];
  await run("npx", ["prisma", "generate", ...schema]);
  await run("npx", ["prisma", "db", "push", "--skip-generate", ...schema]);
  await run("node", ["backend/prisma/seed.js"]);
} else {
  console.log(
    "DATABASE_URL is not set: runs are stored in memory. Start Postgres with `docker compose up -d` and set DATABASE_URL to persist them.",
  );
}

const server = spawn(process.execPath, ["backend/src/server.js"], {
  stdio: "inherit",
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}
server.on("exit", (code) => process.exit(code ?? 0));

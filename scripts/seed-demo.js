// scripts/seed-demo.js
// Purpose: reset the configured Postgres database and load the demo rows.
import { spawnSync } from "node:child_process";
import "dotenv/config";

function run(args) {
  console.log(`> npx ${args.join(" ")}`);
  const result = spawnSync("npx", args, { stdio: "inherit", shell: false });
  if (result.status !== 0) {
    throw new Error(`npx ${args.join(" ")} exited with ${result.status}`);
  }
}

if (!process.env.DATABASE_URL) {
  console.error(
    "DATABASE_URL is not set. Start the compose stack (docker compose up -d postgres) and set DATABASE_URL first.",
  );
  process.exit(1);
}

const schema = ["--schema", "backend/prisma/schema.prisma"];

try {
  // Drop and re-apply the committed migrations, then seed (guides and fixtures).
  run(["prisma", "migrate", "reset", "--force", "--skip-generate", ...schema]);
  run(["prisma", "db", "seed", ...schema]);
  console.log("Demo seed complete. Start the stack with `docker compose up`.");
} catch (error) {
  console.error("Demo seed failed:", error.message);
  process.exit(1);
}

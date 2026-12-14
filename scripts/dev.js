// Starts the API and the live frontend together, so one command demos the agents.
import { spawn } from "node:child_process";
import process from "node:process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const children = [];

// Some shells export PORT=0; the API needs a real port instead.
if (!Number(process.env.PORT)) delete process.env.PORT;

function run(command, args, env = {}) {
  const child = spawn(command, args, {
    stdio: "inherit",
    // Windows can only start npm.cmd through a shell.
    shell: process.platform === "win32",
    env: { ...process.env, ...env },
  });
  children.push(child);
  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`${args.join(" ")} exited with ${code}`);
      shutdown(code);
    }
  });
  return child;
}

function shutdown(code = 0) {
  for (const child of children) child.kill("SIGTERM");
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const webPort = process.env.WEB_PORT ?? "5173";
run(npm, ["run", "dev:api"], {
  DEMO_MODE: process.env.DEMO_MODE ?? "0",
  LLM_PROVIDER: process.env.LLM_PROVIDER ?? "ollama",
  LLM_MODEL:
    process.env.LLM_MODEL ??
    (process.env.LLM_PROVIDER === "gemini" ? "gemini-2.5-flash" : "qwen2.5:3b"),
  WEB_ORIGIN: process.env.WEB_ORIGIN ?? `http://127.0.0.1:${webPort}`,
});
run(
  npm,
  [
    "run",
    "dev",
    "--workspace",
    "@trippilot/frontend",
    "--",
    "--port",
    webPort,
    "--strictPort",
  ],
  {
    VITE_DEMO_MODE: "0",
    ...(process.env.PORT
      ? {
          VITE_API_PROXY_TARGET:
            process.env.VITE_API_PROXY_TARGET ||
            `http://127.0.0.1:${process.env.PORT}`,
        }
      : {}),
  },
);

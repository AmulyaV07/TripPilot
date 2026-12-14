// Configures deterministic tests across all JavaScript workspaces.
import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    include: [
      "backend/**/*.test.js",
      "frontend/**/*.test.{js,jsx}",
      "shared/**/*.test.js",
      "tests/eval/**/*.test.js",
    ],
    environment: "node",
    env: { VITE_DEMO_MODE: "1" },
  },
});

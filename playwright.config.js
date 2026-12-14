import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  // Live-API specs need playwright.live.config.js and its own API server.
  testIgnore: ["live-*.spec.js"],
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:5183",
    headless: true,
  },
  webServer: {
    command: "npm run dev --workspace @trippilot/frontend -- --port 5183",
    env: { VITE_DEMO_MODE: "1" },
    url: "http://127.0.0.1:5183",
    reuseExistingServer: false,
    timeout: 120000,
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});

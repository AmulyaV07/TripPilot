import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: ["live-run.spec.js", "live-routes.spec.js"],
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:5184",
    headless: true,
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    },
  },
  webServer: [
    {
      // The route sweep and trip scenarios share one local client and server.
      command: "node scripts/dev-api.js",
      env: {
        DATABASE_URL: "",
        REDIS_URL: "",
        WATCH_SCHEDULER: "off",
        API_RATE_LIMIT_MAX: "1000",
        PORT: "3102",
        DEMO_MODE: "1",
        WEB_ORIGIN: "http://127.0.0.1:5184",
      },
      url: "http://127.0.0.1:3102/api/health",
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command: "npm run dev --workspace @trippilot/frontend -- --port 5184",
      env: {
        VITE_DEMO_MODE: "0",
        VITE_DEMO_SCENARIOS: "1",
        VITE_API_PROXY_TARGET: "http://127.0.0.1:3102",
      },
      url: "http://127.0.0.1:5184",
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});

// Starts the TripPilot API.
import { buildApp } from "./api/app.js";
import { createRepository } from "./api/repository.js";
import { loadConfig } from "./config.js";
import { createLogger } from "./logger.js";
import { createWatchScheduler } from "./watch/scheduler.js";

const config = loadConfig();
const logger = createLogger({ runId: "api", stage: "boot" });
const repository = await createRepository({ databaseUrl: config.DATABASE_URL });

const app = await buildApp({
  config,
  repository,
  logger: {
    level: config.LOG_LEVEL,
    redact: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.headers['x-api-key']",
    ],
  },
});
const scheduler = config.WATCH_SCHEDULER
  ? createWatchScheduler({
      config,
      tick: () => app.watchService.tick(),
      logger: app.log,
    })
  : null;
if (scheduler) app.addHook("onClose", async () => scheduler.stop());

await app.listen({ port: config.PORT, host: config.HOST });
if (scheduler) {
  await scheduler.start();
  logger.info({ scheduler: scheduler.kind }, "watch scheduler ready");
}

logger.info(
  {
    port: config.PORT,
    repository: repository.kind,
    demoMode: config.DEMO_MODE,
  },
  "TripPilot API listening",
);

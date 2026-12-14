// Implements the backend index module.
import { loadConfigOrExit } from "./config.js";
import { createLogger } from "./logger.js";
const config = loadConfigOrExit();
const logger = createLogger({ runId: "startup", stage: "config" });
logger.info(
  { demoMode: config.DEMO_MODE },
  "TripPilot API foundation is ready",
);

// Implements the backend logger module.
import pino from "pino";
import { loadConfig } from "./config.js";

export function createLogger({
  runId = "startup",
  stage = "boot",
  config = loadConfig(),
} = {}) {
  return pino({
    level: config.LOG_LEVEL,
    base: { runId, stage },
  });
}

export function stageLogger(logger, stage, context = {}) {
  return logger.child({ stage, ...context });
}

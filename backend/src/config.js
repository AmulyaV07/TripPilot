// Implements the backend config module.
import "dotenv/config";
import { z } from "zod";
import { DEFAULT_OLLAMA_TIMEOUT_MS } from "./llm/ollama-llm.js";
const environmentSchema = z
  .object({
    LLM_PROVIDER: z.enum(["gemini", "ollama"]).default("gemini"),
    OLLAMA_BASE_URL: z.url().default("http://127.0.0.1:11434"),
    OLLAMA_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(DEFAULT_OLLAMA_TIMEOUT_MS),
    LIVE_TRAVEL_DATA: z
      .enum(["0", "1"])
      .default("1")
      .transform((value) => value === "1"),
    LIVE_ROAD_ROUTING: z
      .enum(["0", "1"])
      .default("0")
      .transform((value) => value === "1"),
    LLM_API_KEY: z.string().trim().optional(),
    LLM_MODEL: z.string().trim().optional(),
    PLANNER_MAX_TOKENS: z.coerce.number().int().positive().default(8000),
    PLANNER_MAX_CALLS: z.coerce.number().int().positive().default(5),
    DEMO_MODE: z
      .enum(["0", "1"])
      .default("1")
      .transform((value) => value === "1"),
    OPENTRIPMAP_KEY: z.string().trim().optional(),
    DATABASE_URL: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().url().or(z.string().startsWith("postgresql://")).optional(),
    ),
    REDIS_URL: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().url().optional(),
    ),
    PORT: z.coerce.number().int().positive().default(3000),
    HOST: z.string().trim().default("127.0.0.1"),
    WEB_ORIGIN: z.url().default("http://localhost:5173"),
    // Signs the visitor cookie that scopes saved places, collections and
    // guides. Set a real value outside local development.
    SESSION_SECRET: z
      .string()
      .trim()
      .min(16)
      .default("trippilot-local-visitor-secret"),
    API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
    TICKETMASTER_API_KEY: z.string().trim().optional(),
    TICKETMASTER_BASE_URL: z.url().default("https://app.ticketmaster.com"),
    // Uploaded trip files are written under this directory in development.
    CALENDARIFIC_API_KEY: z.string().trim().optional(),
    MEDIA_ROOT: z.string().trim().optional(),
    // Watch agents: per-user active cap, the global daily provider-call cap,
    // the rain alert threshold, and how often due watches are checked.
    WATCH_MAX_ACTIVE: z.coerce.number().int().min(1).default(5),
    WATCH_DAILY_CALL_CAP: z.coerce.number().int().min(1).default(500),
    WATCH_RAIN_MM_THRESHOLD: z.coerce.number().nonnegative().default(2),
    WATCH_TICK_MS: z.coerce.number().int().min(1000).default(60000),
    WATCH_DEV_INTERVAL_MINUTES: z.coerce.number().int().min(1).default(1),
    WATCH_SCHEDULER: z
      .enum(["on", "off"])
      .default("on")
      .transform((value) => value === "on"),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    GEOCODING_BASE_URL: z.url().default("https://geocoding-api.open-meteo.com"),
    WIKIPEDIA_BASE_URL: z.url().default("https://en.wikipedia.org"),
    HTTP_USER_AGENT: z
      .string()
      .trim()
      .min(5)
      .default("TripPilot/0.2 (student travel planner project)"),
    WEATHER_BASE_URL: z.url().default("https://api.open-meteo.com"),
    ATTRACTIONS_BASE_URL: z.url().default("https://api.opentripmap.com"),
    ROUTING_BASE_URL: z.url().default("https://router.project-osrm.org"),
    HTTP_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
    HTTP_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
    HTTP_BACKOFF_MS: z.coerce.number().int().positive().default(250),
    BREAKER_FAILURE_THRESHOLD: z.coerce.number().int().min(1).default(3),
    BREAKER_COOLDOWN_MS: z.coerce.number().int().positive().default(30000),
    TOOL_CACHE_TTL_MS: z.coerce.number().int().positive().default(300000),
  })
  .superRefine((environment, context) => {
    if (
      !environment.DEMO_MODE &&
      environment.LLM_PROVIDER === "gemini" &&
      !environment.LLM_API_KEY
    ) {
      context.addIssue({
        code: "custom",
        path: ["LLM_API_KEY"],
        message: "is required when DEMO_MODE=0",
      });
    }
  });
export class ConfigValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ConfigValidationError";
  }
}
export function loadConfig(environment = process.env) {
  const result = environmentSchema.safeParse(environment);
  if (!result.success) {
    const details = result.error.issues
      .map(
        (issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`,
      )
      .join("; ");
    throw new ConfigValidationError(
      `Invalid environment configuration: ${details}`,
    );
  }
  const config = result.data;
  return {
    ...config,
    LLM_MODEL:
      config.LLM_MODEL ||
      (config.LLM_PROVIDER === "ollama" ? "qwen2.5:3b" : "gemini-2.5-flash"),
  };
}
export function loadConfigOrExit(environment = process.env) {
  try {
    return loadConfig(environment);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown configuration error";
    console.error(message);
    process.exit(1);
  }
}

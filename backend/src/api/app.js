// Builds the Fastify API: security, rate limits and safe errors.
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { createLlm } from "../llm/llm.js";
import { createToolset } from "../tools/index.js";
import { registerTripRoutes } from "./routes/trips.js";
import { createIdentity } from "./identity.js";
import { registerLibraryRoutes } from "./routes/library.js";
import { registerWatchRoutes } from "./routes/watches.js";
import { registerSharingRoutes } from "./routes/sharing.js";
import { registerBookingRoutes } from "./routes/bookings.js";
import { registerMediaRoutes } from "./routes/media.js";
import { registerReceiptRoutes } from "./routes/receipts.js";
import { registerEventRoutes } from "./routes/events.js";
import { registerResearchRoutes } from "./routes/research.js";
import { registerAssistantRoutes } from "./routes/assistant.js";
import { registerSettingsRoutes } from "./routes/settings.js";
import { registerContactRoutes } from "./routes/contact.js";
import { createEventsAgent } from "../agents/events-agent.js";
import { createVision } from "../llm/vision.js";
import { createMediaFiles } from "../media/files.js";
import { MAX_MEDIA_BYTES } from "@trippilot/shared/schemas";
import { join } from "node:path";
import { createWatchService } from "../watch/service.js";
import { createEventBus } from "./sse.js";

export async function buildApp({
  repository,
  config,
  clock = () => Date.now(),
  tools,
  llm,
  mediaFiles,
  vision,
  logger = false,
}) {
  const app = Fastify({ logger });

  await app.register(helmet);
  await app.register(cors, {
    origin: config.WEB_ORIGIN,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  });
  await app.register(multipart, {
    limits: { fileSize: MAX_MEDIA_BYTES, files: 1, fields: 4 },
  });
  await app.register(rateLimit, {
    max: config.API_RATE_LIMIT_MAX,
    timeWindow: "1 minute",
  });

  app.setErrorHandler((error, request, reply) => {
    const status = error.statusCode ?? 500;
    if (error.name === "LibraryError" && status < 500) {
      return reply
        .code(status)
        .send({ code: error.code, userMessage: error.message });
    }
    if (status >= 500 && app.log?.error) {
      app.log.error({ err: error, stage: "api" }, "request failed");
    }
    reply.code(status).send({
      code: status >= 500 ? "INTERNAL_ERROR" : "REQUEST_FAILED",
      userMessage:
        status >= 500
          ? "Something went wrong on our side. Please try again."
          : "The request could not be processed.",
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      code: "NOT_FOUND",
      userMessage: "That endpoint does not exist.",
    });
  });

  const identity = createIdentity({
    secret: config.SESSION_SECRET ?? "trippilot-test-visitor-secret",
    secure: config.WEB_ORIGIN.startsWith("https"),
  });
  app.addHook("onRequest", async (request, reply) => {
    identity.attach(request, reply);
  });

  const bus = createEventBus();
  app.get("/api/health", async (request, reply) => {
    try {
      await repository.checkHealth();
      return { status: "ok", repository: repository.kind };
    } catch {
      return reply.code(503).send({
        status: "unavailable",
        repository: repository.kind,
      });
    }
  });

  const toolset = tools ?? createToolset({ config });
  const model =
    llm ??
    createLlm({
      provider: config.LLM_PROVIDER,
      model: config.LLM_MODEL,
      apiKey: config.LLM_API_KEY,
      baseUrl: config.OLLAMA_BASE_URL,
      timeoutMs: config.OLLAMA_TIMEOUT_MS,
      demoMode: config.DEMO_MODE,
    });
  registerTripRoutes(app, {
    repository,
    bus,
    tools: toolset,
    llm: model,
    clock,
    demoMode: config.DEMO_MODE,
    runBudget: {
      maxTokens: config.PLANNER_MAX_TOKENS,
      maxLlmCalls: config.PLANNER_MAX_CALLS,
    },
  });
  const mediaFilesStore =
    mediaFiles ??
    createMediaFiles({
      root: config.MEDIA_ROOT ?? join(process.cwd(), "backend/storage/media"),
    });

  registerLibraryRoutes(app, { repository });
  registerSettingsRoutes(app, {
    repository,
    clock,
    mediaFiles: mediaFilesStore,
  });
  registerContactRoutes(app, { clock });
  registerSharingRoutes(app, { repository });
  registerBookingRoutes(app, { repository });
  registerEventRoutes(app, {
    events: createEventsAgent({ tool: toolset.events }),
  });
  registerResearchRoutes(app, { tools: toolset });
  registerAssistantRoutes(app, { tools: toolset, llm: model, clock });
  registerReceiptRoutes(app, {
    vision:
      vision ??
      createVision({
        demoMode: config.DEMO_MODE || config.LLM_PROVIDER === "ollama",
        apiKey: config.LLM_API_KEY,
        model: config.LLM_MODEL,
      }),
  });
  registerMediaRoutes(app, { repository, files: mediaFilesStore });

  const watchService = createWatchService({
    repository,
    tools: toolset,
    clock,
    config,
    logger: app.log,
  });
  app.decorate("watchService", watchService);
  registerWatchRoutes(app, {
    repository,
    service: watchService,
    geocode: toolset.geocode,
    demoMode: config.DEMO_MODE,
  });

  app.addHook("onClose", async () => {
    await repository.close?.();
  });

  return app;
}

// Watch agent routes: agents screen CRUD, per-watch results and updates.
import {
  agentWatchSchema,
  unreadCountSchema,
  watchCapabilitiesSchema,
  watchCheckSchema,
  watchCheckSummarySchema,
  watchCreateSchema,
  watchPatchSchema,
  watchTargetSchema,
  watchUpdateSchema,
} from "@trippilot/shared/schemas";
import { LibraryError } from "../library-memory.js";

const invalid = (issues) => ({
  code: "INVALID_REQUEST",
  userMessage: "Some fields need another look.",
  issues: issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  })),
});

export function registerWatchRoutes(
  app,
  { repository, service, geocode, demoMode = false },
) {
  const owner = (request) => request.ownerId;
  const body = (schema, request, reply) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      reply.code(400).send(invalid(parsed.error.issues));
      return null;
    }
    return parsed.data;
  };
  const watchDto = (watch) => agentWatchSchema.parse(watch);
  const updateDto = (update) => watchUpdateSchema.parse(update);

  app.get("/api/watches", async (request) => {
    const watches = await repository.listWatches(owner(request));
    return watches.map(watchDto);
  });

  app.get("/api/watches/capabilities", async () =>
    watchCapabilitiesSchema.parse(service.capabilities),
  );

  app.post("/api/watches", async (request, reply) => {
    const input = body(watchCreateSchema, request, reply);
    if (!input) return reply;
    if (input.intervalMinutes && !demoMode) {
      return reply.code(400).send({
        code: "INVALID_REQUEST",
        userMessage:
          "Custom check intervals are only available in development. Use daily or weekly.",
      });
    }
    if (
      input.kind === "weather-alert" &&
      !service.capabilities.weatherAvailable
    ) {
      return reply.code(503).send({
        code: "WATCH_PROVIDER_DISABLED",
        userMessage: "Live weather watches are disabled on this server.",
      });
    }
    service.assertAvailable(input.kind);
    if ("place" in input.target) {
      const { place, ...target } = input.target;
      let matches;
      try {
        ({ matches } = await geocode.run(place));
      } catch {
        return reply.code(503).send({
          code: "PLACE_LOOKUP_UNAVAILABLE",
          userMessage:
            "City lookup is unavailable right now. Please try again.",
        });
      }
      if (matches.length > 1) {
        throw new LibraryError(
          "WATCH_PLACE_AMBIGUOUS",
          409,
          "Add a state and country to identify the watch location.",
        );
      }
      const [match] = matches;
      if (!match) {
        throw new LibraryError(
          "WATCH_PLACE_NOT_FOUND",
          422,
          "We couldn't find that city. Check the spelling and try again.",
        );
      }
      input.target = watchTargetSchema.parse({
        ...target,
        lat: match.lat,
        lng: match.lng,
        placeName: match.displayName,
        locationSource:
          match.source === "fixtures" ? "local city catalogue" : match.source,
      });
    }
    const watch = await service.createWatch(owner(request), input);
    return reply.code(201).send(watchDto(watch));
  });

  // Development only: runs the same tick the scheduler runs.
  app.post("/api/watches/run", async (request, reply) => {
    if (!demoMode) {
      return reply.code(404).send({
        code: "NOT_FOUND",
        userMessage: "That endpoint does not exist.",
      });
    }
    return watchCheckSummarySchema.parse(await service.tick());
  });

  app.patch("/api/watches/:id", async (request, reply) => {
    const input = body(watchPatchSchema, request, reply);
    if (!input) return reply;
    const watch = await service.setStatus(
      owner(request),
      request.params.id,
      input.status,
    );
    return watchDto(watch);
  });

  app.delete("/api/watches/:id", async (request) => {
    await repository.deleteWatch(owner(request), request.params.id);
    return { removed: true };
  });

  app.get("/api/watches/:id/checks", async (request) => {
    const checks = await repository.listWatchChecks(
      owner(request),
      request.params.id,
    );
    return watchCheckSchema.array().parse(checks);
  });

  app.get("/api/watches/:id/results", async (request) => {
    const updates = await repository.listWatchUpdates(
      owner(request),
      request.params.id,
    );
    return updates.map(updateDto);
  });

  app.get("/api/updates", async (request) => {
    const unreadOnly = request.query?.unread === "1";
    const updates = await repository.listUpdates(owner(request), {
      unreadOnly,
    });
    return updates.map(updateDto);
  });

  app.get("/api/updates/unread-count", async (request) =>
    unreadCountSchema.parse({
      count: await repository.unreadCount(owner(request)),
    }),
  );

  app.post("/api/updates/read-all", async (request) => {
    await repository.markAllUpdatesRead(owner(request));
    return { count: 0 };
  });

  app.post("/api/updates/:id/read", async (request) => {
    const update = await repository.markUpdateRead(
      owner(request),
      request.params.id,
    );
    return updateDto(update);
  });
}

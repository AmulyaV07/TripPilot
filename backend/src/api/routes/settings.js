// Visitor settings: profile, preferences, assistant, notifications and data.
import {
  assistantSettingsSchema,
  notificationSettingsSchema,
  profileSchema,
  tripPreferenceSchema,
  userPreferencesSchema,
} from "@trippilot/shared/schemas";
import { defaults } from "../../settings/defaults.js";
import { requireTripAccess } from "../access.js";

const invalid = (issues) => ({
  code: "INVALID_REQUEST",
  userMessage: "Some fields need another look.",
  issues: issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  })),
});

const settingRoutes = [
  ["profile", profileSchema],
  ["preferences", userPreferencesSchema],
  ["assistant", assistantSettingsSchema],
  ["notifications", notificationSettingsSchema],
];

export function registerSettingsRoutes(
  app,
  { repository, clock = () => Date.now(), mediaFiles },
) {
  const owner = (request) => request.ownerId;
  const now = () => new Date(clock()).toISOString();
  const stamped = (schema, value) =>
    schema.shape?.updatedAt
      ? { ...value, updatedAt: value.updatedAt ?? now() }
      : value;

  for (const [key, schema] of settingRoutes) {
    app.get(`/api/settings/${key}`, async (request) => {
      const stored = await repository.getVisitorSetting(owner(request), key);
      return schema.parse(
        stamped(schema, { ...defaults[key], ...(stored ?? {}) }),
      );
    });

    app.put(`/api/settings/${key}`, async (request, reply) => {
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send(invalid(parsed.error.issues));
      }
      const saved = await repository.saveVisitorSetting(
        owner(request),
        key,
        stamped(schema, parsed.data),
      );
      return schema.parse(saved);
    });
  }

  app.get("/api/settings/remembered", async (request) =>
    repository.listRememberedPreferences(owner(request)),
  );

  app.delete("/api/settings/remembered", async (request) => {
    await repository.clearRememberedPreferences(owner(request));
    return { removed: true };
  });

  app.delete("/api/settings/remembered/:id", async (request) => {
    await repository.deleteRememberedPreference(
      owner(request),
      request.params.id,
    );
    return { removed: true };
  });

  // One set of preferences per traveller per trip, as in the offline store.
  app.get("/api/trips/:tripId/preferences", async (request) => {
    await requireTripAccess(repository, request.params.tripId, owner(request));
    return repository.getTripPreferences(owner(request), request.params.tripId);
  });

  app.put("/api/trips/:tripId/preferences", async (request, reply) => {
    await requireTripAccess(repository, request.params.tripId, owner(request), {
      write: true,
    });
    const parsed = tripPreferenceSchema.safeParse({
      ...request.body,
      tripId: request.params.tripId,
      updatedAt: now(),
    });
    if (!parsed.success) {
      return reply.code(400).send(invalid(parsed.error.issues));
    }
    return repository.saveTripPreferences(
      owner(request),
      request.params.tripId,
      parsed.data,
    );
  });

  app.get("/api/data/export", async (request) => {
    const visitorId = owner(request);
    const runs = (await repository.listRuns()).filter(
      (run) => run.ownerId === visitorId,
    );
    const bookings = (
      await Promise.all(runs.map((run) => repository.listTripBookings(run.id)))
    ).flat();
    return {
      exportedAt: now(),
      trips: runs,
      bookings,
      profile: await repository.getVisitorSetting(visitorId, "profile"),
      preferences: await repository.getVisitorSetting(visitorId, "preferences"),
      assistant: await repository.getVisitorSetting(visitorId, "assistant"),
      notifications: await repository.getVisitorSetting(
        visitorId,
        "notifications",
      ),
      remembered: await repository.listRememberedPreferences(visitorId),
      saved: await repository.listSavedPlaces(visitorId),
      collections: await repository.listCollections(visitorId),
    };
  });

  // The data screen's delete: everything this visitor wrote, nothing else.
  app.delete("/api/data", async (request) => {
    const visitorId = owner(request);
    for (const path of await repository.deleteMediaForOwner(visitorId)) {
      await mediaFiles?.remove(path);
    }
    await repository.deleteBookingsForOwner(visitorId);
    await repository.deleteWatchesForOwner(visitorId);
    await repository.deleteSharingForOwner(visitorId);
    await repository.deleteLibraryForOwner(visitorId);
    await repository.deleteVisitorSettings(visitorId);
    await repository.deleteRunsForOwner(visitorId);
    return { removed: true };
  });
}

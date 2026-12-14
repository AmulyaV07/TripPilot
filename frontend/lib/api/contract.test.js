// @vitest-environment node
// Parses mock and live responses with the same schemas, side by side.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  assistantSettingsSchema,
  bookingSchema,
  chatMessageSchema,
  chatThreadSchema,
  collectionSchema,
  guideSchema,
  notificationSettingsSchema,
  profileSchema,
  rememberedPreferenceSchema,
  savedPlaceSchema,
  shareLinkDtoSchema,
  tripMediaDtoSchema,
  tripPreferenceSchema,
  tripSchema,
  watchCapabilitiesSchema,
  watchUpdateSchema,
  agentWatchSchema,
  userPreferencesSchema,
} from "@trippilot/shared/schemas";
import { buildApp } from "../../../backend/src/api/app.js";
import { createMemoryRepository } from "../../../backend/src/api/repository.js";
import { createMockLlm } from "../../../backend/src/llm/llm.js";
import { AgentApiClient } from "./agent-client.js";
import { MockApiClient } from "./mock-client.js";

const config = {
  WEB_ORIGIN: "http://localhost:5173",
  API_RATE_LIMIT_MAX: 5000,
  DEMO_MODE: true,
  LLM_MODEL: "gemini-2.5-flash",
  PLANNER_MAX_TOKENS: 8000,
  PLANNER_MAX_CALLS: 5,
  SESSION_SECRET: "contract-test-secret-value",
};

const request = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-04-01",
  returnDate: "2027-04-04",
  travelers: 1,
  budget: 40000,
  currency: "INR",
};

// Turns the Fastify app into a fetch the live client can talk to, keeping the
// visitor cookie the API sets on the first request.
function fetchFor(app) {
  let cookie = "";
  return async (path, options = {}) => {
    const url = new URL(path, "http://contract.test");
    const response = await app.inject({
      method: options.method ?? "GET",
      url: `${url.pathname}${url.search}`,
      headers: { ...(options.headers ?? {}), ...(cookie ? { cookie } : {}) },
      payload: options.body,
    });
    const setCookie = response.headers["set-cookie"];
    if (setCookie) {
      const first = Array.isArray(setCookie) ? setCookie[0] : setCookie;
      cookie = first.split(";")[0];
    }
    return {
      ok: response.statusCode >= 200 && response.statusCode < 300,
      status: response.statusCode,
      headers: { get: () => null },
      json: async () => (response.body ? JSON.parse(response.body) : null),
      text: async () => response.body,
      body: null,
    };
  };
}

const keysOf = (value) => Object.keys(value).sort();

it("keeps concurrent initial requests under one Fastify visitor", async () => {
  const fresh = new AgentApiClient(fetchFor(app));
  const [first, second] = await Promise.all([
    fresh.startRun("happy", request),
    fresh.startRun("happy", request),
  ]);
  expect((await fresh.getRun(first.runId)).runId).toBe(first.runId);
  expect((await fresh.getRun(second.runId)).runId).toBe(second.runId);
});

let app;
let live;
let mock;
let runId;

beforeAll(async () => {
  app = await buildApp({
    repository: createMemoryRepository(),
    config,
    llm: createMockLlm({ script: [{ kind: "grounded" }] }),
  });
  await app.ready();
  live = new AgentApiClient(fetchFor(app));
  const started = await live.startRun("happy", request);
  runId = started.runId;
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const run = await live.getRun(runId);
    if (run.status !== "running") break;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
});

beforeEach(() => {
  globalThis.localStorage?.clear?.();
  mock = new MockApiClient();
});

describe("mock and live agree on the contract", () => {
  it("trips", async () => {
    const mockTrips = tripSchema.array().parse(await mock.listTrips());
    const liveTrips = tripSchema.array().parse(await live.listTrips());
    expect(mockTrips.length).toBeGreaterThan(0);
    expect(keysOf(liveTrips[0])).toEqual(keysOf(mockTrips[0]));
    expect(liveTrips[0].id).toBe(runId);
  });

  it("chats", async () => {
    const mockThreads = chatThreadSchema
      .array()
      .parse(await mock.listChatThreads());
    const liveThreads = chatThreadSchema
      .array()
      .parse(await live.listChatThreads());
    expect(keysOf(liveThreads[0])).toEqual(keysOf(mockThreads[0]));

    const mockMessages = chatMessageSchema
      .array()
      .parse(await mock.listChats());
    const liveMessages = chatMessageSchema
      .array()
      .parse(await live.listChats(runId));
    expect(keysOf(liveMessages[0])).toEqual(keysOf(mockMessages[0]));
  });

  it("bookings", async () => {
    const input = {
      id: "booking-contract",
      type: "stay",
      title: "Fontainhas heritage house",
      date: "2027-04-01",
      cost: 7800,
      currency: "INR",
      status: "booked",
    };
    await live.addBooking({ ...input, tripId: runId });
    const mockBooking = bookingSchema.array().parse(await mock.listBookings());
    const liveBooking = bookingSchema
      .array()
      .parse(await live.listBookings(runId));
    expect(liveBooking[0]).toMatchObject({
      tripId: runId,
      type: "stay",
      title: "Fontainhas heritage house",
      status: "booked",
      source: "manual",
    });
    expect(keysOf(liveBooking[0])).toEqual(
      expect.arrayContaining([
        "id",
        "tripId",
        "type",
        "title",
        "date",
        "cost",
        "currency",
        "status",
        "source",
      ]),
    );
    expect(keysOf(mockBooking[0])).toEqual(
      expect.arrayContaining(["id", "tripId", "type", "title", "status"]),
    );
  });

  it("saved places, collections and guides", async () => {
    await live.saveItem({
      id: "place-fontainhas",
      name: "Fontainhas",
      lat: 15.4988,
      lng: 73.8291,
      type: "attraction",
    });
    const mockSaved = savedPlaceSchema.array().parse(await mock.listSaved());
    const liveSaved = savedPlaceSchema.array().parse(await live.listSaved());
    expect(liveSaved[0]).toMatchObject({
      id: "place-fontainhas",
      name: "Fontainhas",
      type: "attraction",
    });
    expect(keysOf(mockSaved[0])).toEqual(
      expect.arrayContaining(keysOf(liveSaved[0])),
    );

    await live.createCollection({ name: "Goa ideas" });
    const mockCollections = collectionSchema
      .array()
      .parse(await mock.listCollections());
    const liveCollections = collectionSchema
      .array()
      .parse(await live.listCollections());
    expect(keysOf(liveCollections[0])).toEqual(keysOf(mockCollections[0]));

    const mockGuides = guideSchema.array().parse(await mock.listGuides());
    const liveGuides = guideSchema.array().parse(await live.listGuides());
    expect(liveGuides.length).toBeGreaterThan(0);
    expect(mockGuides.length).toBeGreaterThan(0);
    expect(keysOf(liveGuides[0])).toEqual(
      expect.arrayContaining([
        "id",
        "slug",
        "title",
        "destination",
        "summary",
        "status",
        "places",
        "updatedAt",
      ]),
    );
  });

  it("agents and updates", async () => {
    const mockWatches = agentWatchSchema
      .array()
      .parse(await mock.listWatches());
    expect(mockWatches.length).toBeGreaterThan(0);
    expect(
      watchCapabilitiesSchema.parse(await live.watchCapabilities()),
    ).toMatchObject({
      weatherAvailable: false,
      persistent: false,
    });
    await expect(
      live.createWatch({
        kind: "flight-price",
        target: {
          type: "flight-price",
          origin: { city: "Bengaluru", country: "India" },
          destination: { city: "Goa", country: "India" },
          date: "2027-04-01",
        },
      }),
    ).rejects.toThrow(/unavailable/i);
    await expect(
      live.createWatch({
        kind: "weather-alert",
        target: {
          type: "weather-alert",
          place: { city: "Goa", country: "India" },
          startDate: "2027-04-01",
          endDate: "2027-04-02",
        },
      }),
    ).rejects.toThrow(/disabled/i);
    expect(agentWatchSchema.array().parse(await live.listWatches())).toEqual(
      [],
    );

    const mockUpdates = watchUpdateSchema
      .array()
      .parse(await mock.listUpdates());
    const liveUpdates = watchUpdateSchema
      .array()
      .parse(await live.listUpdates());
    expect(mockUpdates[0].title).toMatch(/^Demo sample/);
    expect(Array.isArray(liveUpdates)).toBe(true);
  });

  it("sharing", async () => {
    const mockShare = shareLinkDtoSchema.parse(
      await mock.createShareLink("trip-1"),
    );
    const liveShare = shareLinkDtoSchema.parse(
      await live.createShareLink(runId),
    );
    expect(keysOf(liveShare)).toEqual(keysOf(mockShare));
    expect(await live.getSharedTrip(liveShare.token)).toMatchObject({
      tripId: runId,
    });
  });

  it("media", async () => {
    const mockMedia = tripMediaDtoSchema
      .array()
      .parse(await mock.listTripMedia("trip-1"));
    const liveMedia = tripMediaDtoSchema
      .array()
      .parse(await live.listTripMedia(runId));
    expect(mockMedia).toEqual([]);
    expect(liveMedia).toEqual([]);
  });

  it("settings and preferences", async () => {
    const mockProfile = profileSchema.parse(await mock.getProfile());
    const liveProfile = profileSchema.parse(await live.getProfile());
    expect(keysOf(liveProfile)).toEqual(keysOf(mockProfile));

    const mockPreferences = userPreferencesSchema.parse(
      await mock.getPreferences(),
    );
    const livePreferences = userPreferencesSchema.parse(
      await live.getPreferences(),
    );
    expect(keysOf(livePreferences)).toEqual(keysOf(mockPreferences));

    const mockAssistant = assistantSettingsSchema.parse(
      await mock.getAssistantSettings(),
    );
    const liveAssistant = assistantSettingsSchema.parse(
      await live.getAssistantSettings(),
    );
    expect(keysOf(liveAssistant)).toEqual(keysOf(mockAssistant));

    const mockNotifications = notificationSettingsSchema.parse(
      await mock.getNotificationSettings(),
    );
    const liveNotifications = notificationSettingsSchema.parse(
      await live.getNotificationSettings(),
    );
    expect(keysOf(liveNotifications)).toEqual(keysOf(mockNotifications));

    expect(
      rememberedPreferenceSchema
        .array()
        .parse(await live.listRememberedPreferences()),
    ).toEqual([]);

    await live.saveTripPreferences({
      tripId: runId,
      dietary: ["vegetarian"],
      updatedAt: new Date().toISOString(),
    });
    const tripPreferences = tripPreferenceSchema.parse(
      await live.getTripPreferences(runId),
    );
    expect(tripPreferences.dietary).toEqual(["vegetarian"]);
  });

  it("data export and contact", async () => {
    const exported = await live.exportData();
    expect(keysOf(exported)).toEqual(
      expect.arrayContaining(["exportedAt", "trips", "bookings", "profile"]),
    );
    expect(exported.trips).toHaveLength(1);

    const receipt = await live.submitContact({
      name: "Asha Rao",
      email: "asha@example.com",
      topic: "support",
      message: "The contract test sends this and expects an acknowledgement.",
      createdAt: new Date().toISOString(),
    });
    expect(receipt).toEqual({ received: true });
  });
});

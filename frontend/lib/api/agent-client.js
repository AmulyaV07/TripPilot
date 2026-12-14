// Reads the real agent pipeline: runs, their stage data, and the trip views built from them.
import { z } from "zod";
import {
  acceptInviteResultSchema,
  assistantReplySchema,
  agentWatchSchema,
  assistantSettingsSchema,
  notificationSettingsSchema,
  profileSchema,
  rememberedPreferenceSchema,
  userPreferencesSchema,
  bookingSchema,
  collectionSchema,
  tripMediaDtoSchema,
  tripPreferenceSchema,
  receiptExtractionSchema,
  researchResultSchema,
  localEventsOutputSchema,
  guideSaveResultSchema,
  guideSchema,
  itinerarySchema,
  publicTripSchema,
  savedPlaceSchema,
  runScenarioSchema,
  shareLinkDtoSchema,
  storedTripRequestSchema,
  tripInviteDtoSchema,
  tripRequestSchema,
  unreadCountSchema,
  watchCreateSchema,
  watchCapabilitiesSchema,
  watchCheckSchema,
  watchUpdateSchema,
} from "@trippilot/shared/schemas";
import { MockApiClient } from "./mock-client";
import { consumeRunEventStream } from "./sse.js";
import { placePhoto } from "../guide-images.js";

const STAGES_KEY = "trippilot.trip-overrides.v1";
const NOTES_KEY = "trippilot.trip-notes.v1";
const DAY_MS = 24 * 60 * 60 * 1000;
const isRunId = (id) => String(id).startsWith("run-");

const failureSchema = z
  .object({
    name: z.string().optional(),
    code: z.string().optional(),
    message: z.string().optional(),
  })
  .partial()
  .nullable();

const runSummarySchema = z.object({
  runId: z.string().min(1),
  status: z.string().min(1),
  createdAt: z.string().min(1),
  finishedAt: z.string().nullable().optional(),
  request: storedTripRequestSchema.optional(),
  result: z.unknown().nullable(),
  failure: failureSchema.optional(),
});

const runsResponseSchema = z.object({ runs: runSummarySchema.array() });

const stageSchema = z.object({
  seq: z.number(),
  stage: z.string(),
  status: z.string(),
  durationMs: z.number(),
  summary: z.string().nullable().optional(),
  data: z.unknown().nullable().optional(),
  errors: z.array(z.unknown()).default([]),
});

const stagesResponseSchema = z.object({
  runId: z.string().min(1),
  stages: stageSchema.array(),
});

const finishedResultSchema = z.object({
  status: z.string().optional(),
  final: z
    .object({
      itinerary: itinerarySchema.optional(),
      breakdown: z.unknown().optional(),
      warnings: z.array(z.unknown()).default([]),
      repairs: z.array(z.unknown()).default([]),
      status: z.string().optional(),
      missing: z.array(z.string()).default([]),
      sources: z.record(z.string(), z.string()).optional(),
      plannerFallback: z.string().optional(),
    })
    .partial()
    .nullable()
    .optional(),
});

const iso = (date) => date.toISOString().slice(0, 10);

// A fortnight out keeps every ad-hoc demo run in the future.
export function defaultTripRequest() {
  const departure = new Date(Date.now() + 14 * DAY_MS);
  const back = new Date(departure.getTime() + 4 * DAY_MS);
  return {
    origin: { city: "Bengaluru", country: "India" },
    destination: { city: "Goa", country: "India" },
    departureDate: iso(departure),
    returnDate: iso(back),
    travelers: 1,
    budget: 15000,
    currency: "INR",
  };
}

async function readJson(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      body.userMessage ?? `The API failed (HTTP ${response.status}).`,
    );
    error.code = body.code ?? "REQUEST_FAILED";
    error.status = response.status;
    error.choices = Array.isArray(body.choices)
      ? body.choices.filter((choice) => typeof choice === "string")
      : [];
    throw error;
  }
  return body;
}

// Turns stage records into the places and weather the trip screens draw.
export function entitiesFromStages(stages = []) {
  const data = [...stages].reverse().find((stage) => stage?.data)?.data ?? {};
  const attractionPlaces = data.agents?.attractions?.data?.places ?? [];
  const stays = data.agents?.stay?.data?.stays ?? [];
  const first = (list) => list?.[0] ?? null;
  const places = [];

  for (const [key, match] of [
    ["origin", data.origin],
    ["destination", data.destination],
  ]) {
    if (match && Number.isFinite(Number(match.lat))) {
      places.push({
        id: key,
        name: match.name ?? key,
        lat: Number(match.lat),
        lng: Number(match.lng),
        type: key === "origin" ? "transport" : "attraction",
      });
    }
  }
  for (const place of attractionPlaces) {
    places.push({
      id: place.id,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      type: place.type ?? "attraction",
      image: place.image,
      description: place.description,
      source: place.source,
      sourceUrl: place.sourceUrl,
    });
  }
  // Pin the stay the plan actually booked, not just the first one listed.
  const stayId = data.budget?.breakdown?.selected?.stayId;
  const stay = stays.find((entry) => entry.id === stayId) ?? first(stays);
  // A hotel without its own coordinates is listed but never pinned on the map.
  if (stay && !stay.approximate && Number.isFinite(Number(stay.lat))) {
    places.push({
      id: stay.id,
      name: stay.name,
      lat: Number(stay.lat),
      lng: Number(stay.lng),
      type: "stay",
      source:
        stay.source === "fixtures"
          ? "Sample accommodation estimate"
          : stay.source,
    });
  }

  return {
    places,
    weatherDays: data.agents?.weather?.data?.days ?? [],
    weatherSource: data.agents?.weather?.data?.source,
    forecastWindow: data.agents?.weather?.data?.forecastWindow,
    breakdown: data.budget?.breakdown ?? null,
    transport: data.agents?.transport?.data?.options ?? [],
    stays,
    mappedStays: data.agents?.stay?.data?.mappedStays ?? [],
    attractions: attractionPlaces,
    dining: data.agents?.food ?? null,
    warnings: data.critic?.warnings ?? [],
  };
}

// Builds the trip view the screens render from one finished run.
export function tripFromRun(run) {
  const result = finishedResultSchema.parse(run.result ?? {}) ?? {};
  const final = result.final ?? null;
  const request = run.request;
  const itinerary = final?.itinerary ?? null;
  const status =
    run.status === "failed"
      ? "failed"
      : itinerary && run.status !== "running"
        ? "ready"
        : "planning";
  const nights = Math.max(
    1,
    Math.round(
      (new Date(`${request.returnDate}T00:00:00Z`) -
        new Date(`${request.departureDate}T00:00:00Z`)) /
        DAY_MS,
    ),
  );
  return {
    id: run.runId,
    runId: run.runId,
    title: `${request.destination.city} · ${nights} ${nights === 1 ? "night" : "nights"}`,
    origin: request.origin,
    destination: request.destination,
    departureDate: request.departureDate,
    returnDate: request.returnDate,
    travelers: request.travelers,
    budget: request.budget,
    currency: request.currency ?? "INR",
    status,
    itinerary: itinerary ?? undefined,
    placeIds: [],
    updatedAt: run.finishedAt ?? run.createdAt,
    breakdown: final?.breakdown ?? null,
    warnings: final?.warnings ?? [],
    repairs: final?.repairs ?? [],
    missing: final?.missing ?? [],
    sources: final?.sources,
    plannerFallback: final?.plannerFallback,
    runStatus: run.status,
    failure: run.failure ?? null,
  };
}

export class AgentApiClient extends MockApiClient {
  constructor(fetchImpl) {
    super();
    const fetchApi = fetchImpl ?? globalThis.fetch?.bind(globalThis);
    let firstRequest;
    let receivedResponse = false;
    this.fetchImpl = async (path, options) => {
      // The first response sets the visitor cookie. Concurrent requests without
      // it can assign different owners to trip creation and the progress stream.
      while (!receivedResponse && firstRequest) {
        await firstRequest.catch(() => {});
      }
      if (receivedResponse) return fetchApi(path, options);
      firstRequest = fetchApi(path, options)
        .then((response) => {
          receivedResponse = true;
          return response;
        })
        .finally(() => {
          firstRequest = null;
        });
      return firstRequest;
    };
  }

  async request(path, options = {}) {
    const response = await this.fetchImpl(path, options);
    return readJson(response);
  }

  // Library calls go to the API, where the visitor cookie scopes ownership.
  async library(path, options = {}, schema) {
    const response = await this.fetchImpl(path, {
      credentials: "same-origin",
      ...options,
      ...(options.body === undefined
        ? {}
        : { headers: { "content-type": "application/json" } }),
    });
    if (!response.ok)
      throw new Error(`API request failed with HTTP ${response.status}`);
    const json = await response.json();
    return schema ? schema.parse(json) : json;
  }

  async listSaved() {
    return this.library("/api/saved", {}, savedPlaceSchema.array());
  }

  async saveItem(item) {
    return this.library(
      "/api/saved",
      { method: "POST", body: JSON.stringify(item) },
      savedPlaceSchema,
    );
  }

  async removeSavedItem(id) {
    await this.library(`/api/saved/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return true;
  }

  async listCollections() {
    return this.library("/api/collections", {}, collectionSchema.array());
  }

  async createCollection(input) {
    return this.library(
      "/api/collections",
      { method: "POST", body: JSON.stringify(input) },
      collectionSchema,
    );
  }

  async updateCollection(id, patch) {
    return this.library(
      `/api/collections/${id}`,
      { method: "PATCH", body: JSON.stringify(patch) },
      collectionSchema,
    );
  }

  async deleteCollection(id) {
    await this.library(`/api/collections/${id}`, { method: "DELETE" });
    return true;
  }

  async addCollectionItem(id, item) {
    return this.library(
      `/api/collections/${id}/items`,
      { method: "POST", body: JSON.stringify(item) },
      collectionSchema,
    );
  }

  async removeCollectionItem(id, itemId) {
    return this.library(
      `/api/collections/${id}/items/${itemId}`,
      {
        method: "DELETE",
      },
      collectionSchema,
    );
  }

  async reorderCollection(id, itemIds) {
    return this.library(
      `/api/collections/${id}/reorder`,
      { method: "POST", body: JSON.stringify({ itemIds }) },
      collectionSchema,
    );
  }

  async shareCollection(id) {
    return this.library(`/api/collections/${id}/share`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  }

  async getSharedCollection(token) {
    return this.library(
      `/api/collections/shared/${token}`,
      {},
      collectionSchema,
    );
  }

  async listGuides() {
    return this.library("/api/guides", {}, guideSchema.array());
  }

  async searchGuides(query) {
    return this.library(
      `/api/guides/search?q=${encodeURIComponent(query)}`,
      {},
      guideSchema.array(),
    );
  }

  async getGuide(slug) {
    return this.library(
      `/api/guides/${encodeURIComponent(slug)}`,
      {},
      guideSchema,
    );
  }

  async createGuide(input) {
    return this.library(
      "/api/guides",
      { method: "POST", body: JSON.stringify(input) },
      guideSchema,
    );
  }

  async updateGuide(id, patch) {
    return this.library(
      `/api/guides/${id}`,
      { method: "PATCH", body: JSON.stringify(patch) },
      guideSchema,
    );
  }

  async setGuidePublished(id, published) {
    return this.library(
      `/api/guides/${id}/publish`,
      { method: "POST", body: JSON.stringify({ published }) },
      guideSchema,
    );
  }

  async saveGuide(id) {
    return this.library(
      `/api/guides/${id}/save`,
      { method: "POST", body: JSON.stringify({}) },
      guideSaveResultSchema,
    );
  }

  overrides() {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(window.localStorage.getItem(STAGES_KEY) ?? "{}");
    } catch {
      return {};
    }
  }

  setOverride(tripId, patch) {
    if (typeof window === "undefined") return patch;
    const next = { ...this.overrides(), [tripId]: patch };
    window.localStorage.setItem(STAGES_KEY, JSON.stringify(next));
    return patch;
  }

  // Notes a traveller adds to a run live beside the trip's own overrides.
  notes() {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(window.localStorage.getItem(NOTES_KEY) ?? "{}");
    } catch {
      return {};
    }
  }

  addNote(message) {
    if (typeof window === "undefined") return message;
    const all = this.notes();
    const list = all[message.tripId] ?? [];
    if (!list.some((entry) => entry.id === message.id)) list.push(message);
    all[message.tripId] = list;
    window.localStorage.setItem(NOTES_KEY, JSON.stringify(all));
    return message;
  }

  notesFor(tripId) {
    return this.notes()[tripId] ?? [];
  }

  async listRuns() {
    const body = runsResponseSchema.parse(await this.request("/api/trips"));
    return body.runs;
  }

  async getRun(runId) {
    const body = runSummarySchema.parse(
      await this.request(`/api/trips/${encodeURIComponent(runId)}`),
    );
    return body;
  }

  async listStages(runId, { workspace = false } = {}) {
    const body = stagesResponseSchema.parse(
      await this.request(
        `/api/trips/${encodeURIComponent(runId)}/stages${workspace ? "?view=workspace" : ""}`,
      ),
    );
    return body.stages;
  }

  async startRun(scenario, request) {
    const parsed = runScenarioSchema.parse(scenario);
    const body = tripRequestSchema.parse(request ?? defaultTripRequest());
    const started = await this.request("/api/trips", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-trippilot-scenario": parsed,
      },
      body: JSON.stringify(body),
    });
    return { runId: z.string().min(1).parse(started.runId), scenario: parsed };
  }

  // One call that starts a run for the traveller's own search.
  async startTrip(request, scenario = "happy") {
    const run = await this.startRun(scenario, request);
    return { tripId: run.runId, runId: run.runId, scenario: run.scenario };
  }

  async subscribeToRun(runId, scenario, onEvent, signal) {
    runScenarioSchema.parse(scenario);
    const response = await this.fetchImpl(
      `/api/trips/${encodeURIComponent(runId)}/events`,
      { signal },
    );
    await consumeRunEventStream(response, onEvent, signal);
  }

  async listTripMedia(tripId) {
    return this.library(
      `/api/trips/${encodeURIComponent(tripId)}/media`,
      {},
      tripMediaDtoSchema.array(),
    );
  }

  async uploadTripMedia(tripId, file) {
    const body = new FormData();
    body.append("file", file);
    const response = await this.fetchImpl(
      `/api/trips/${encodeURIComponent(tripId)}/media`,
      { method: "POST", body, credentials: "same-origin" },
    );
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      throw new Error(
        problem.userMessage ?? `Upload failed with HTTP ${response.status}`,
      );
    }
    return tripMediaDtoSchema.parse(await response.json());
  }

  async listEvents({ city, from, to }) {
    const query = new URLSearchParams({ city, from, to }).toString();
    return this.library(`/api/events?${query}`, {}, localEventsOutputSchema);
  }

  async askAssistant(input) {
    return assistantReplySchema.parse(
      await this.request("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      }),
    );
  }

  async runResearch(input) {
    return researchResultSchema.parse(
      await this.request("/api/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      }),
    );
  }

  async extractReceipt(file) {
    const body = new FormData();
    body.append("file", file);
    const response = await this.fetchImpl("/api/receipts/extract", {
      method: "POST",
      body,
      credentials: "same-origin",
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      throw new Error(
        problem.userMessage ??
          `Could not read the receipt (HTTP ${response.status}).`,
      );
    }
    return receiptExtractionSchema
      .extend({ sample: z.boolean().optional() })
      .parse(await response.json());
  }

  async deleteTripMedia(id) {
    await this.library(`/api/media/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return true;
  }

  // Booking records live on the server, scoped to the trip's owner.
  async listBookings(tripId) {
    if (!tripId) return super.listBookings();
    return this.library(
      `/api/trips/${encodeURIComponent(tripId)}/bookings`,
      {},
      bookingSchema.array(),
    );
  }

  async addBooking(booking) {
    const input = bookingSchema.parse(booking);
    return this.library(
      `/api/trips/${encodeURIComponent(input.tripId)}/bookings`,
      {
        method: "POST",
        body: JSON.stringify({
          type: input.type,
          title: input.title,
          date: input.date,
          cost: input.cost,
          currency: input.currency,
          status: input.status,
          source: input.source ?? "manual",
          ...(input.confirmationCode
            ? { confirmationCode: input.confirmationCode }
            : {}),
        }),
      },
      bookingSchema,
    );
  }

  async updateBooking(booking) {
    const input = bookingSchema.parse(booking);
    return this.library(
      `/api/bookings/${encodeURIComponent(input.id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          type: input.type,
          title: input.title,
          date: input.date,
          cost: input.cost,
          currency: input.currency,
          status: input.status,
          ...(input.confirmationCode
            ? { confirmationCode: input.confirmationCode }
            : {}),
        }),
      },
      bookingSchema,
    );
  }

  async deleteBooking(id) {
    await this.library(`/api/bookings/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return true;
  }

  // Sharing: a public read-only link plus viewer and editor invites.
  async getShareLink(tripId) {
    const response = await this.fetchImpl(
      `/api/trips/${encodeURIComponent(tripId)}/share`,
      { credentials: "same-origin" },
    );
    if (response.status === 404) return null;
    if (!response.ok)
      throw new Error(`API request failed with HTTP ${response.status}`);
    return shareLinkDtoSchema.parse(await response.json());
  }

  async createShareLink(tripId) {
    return this.library(
      `/api/trips/${encodeURIComponent(tripId)}/share`,
      { method: "POST" },
      shareLinkDtoSchema,
    );
  }

  async revokeShareLink(tripId) {
    await this.library(
      `/api/trips/${encodeURIComponent(tripId)}/share/revoke`,
      { method: "POST" },
    );
    return true;
  }

  async getSharedTrip(token) {
    const response = await this.fetchImpl(
      `/api/share/trips/${encodeURIComponent(token)}`,
      { credentials: "same-origin" },
    );
    if (response.status === 404) return null;
    if (!response.ok)
      throw new Error(`API request failed with HTTP ${response.status}`);
    return publicTripSchema.parse(await response.json());
  }

  async listInvites(tripId) {
    return this.library(
      `/api/trips/${encodeURIComponent(tripId)}/invites`,
      {},
      tripInviteDtoSchema.array(),
    );
  }

  async inviteToTrip(tripId, input) {
    return this.library(
      `/api/trips/${encodeURIComponent(tripId)}/invites`,
      { method: "POST", body: JSON.stringify(input) },
      tripInviteDtoSchema,
    );
  }

  async updateInviteRole(id, role) {
    return this.library(
      `/api/invites/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify({ role }) },
      tripInviteDtoSchema,
    );
  }

  async removeInvite(id) {
    await this.library(`/api/invites/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return true;
  }

  async acceptInvite(token) {
    return this.library(
      `/api/invites/${encodeURIComponent(token)}/accept`,
      { method: "POST" },
      acceptInviteResultSchema,
    );
  }

  // Watch agents and their updates; the visitor cookie scopes ownership.
  async watchCapabilities() {
    return this.library(
      "/api/watches/capabilities",
      {},
      watchCapabilitiesSchema,
    );
  }

  async listWatchChecks(id) {
    return this.library(
      `/api/watches/${encodeURIComponent(id)}/checks`,
      {},
      watchCheckSchema.array(),
    );
  }

  async listWatches() {
    return this.library("/api/watches", {}, agentWatchSchema.array());
  }

  async createWatch(input) {
    return agentWatchSchema.parse(
      await this.request("/api/watches", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(watchCreateSchema.parse(input)),
      }),
    );
  }

  async setWatchStatus(id, status) {
    return this.library(
      `/api/watches/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify({ status }) },
      agentWatchSchema,
    );
  }

  async deleteWatch(id) {
    await this.library(`/api/watches/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return true;
  }

  async listWatchResults(id) {
    return this.library(
      `/api/watches/${encodeURIComponent(id)}/results`,
      {},
      watchUpdateSchema.array(),
    );
  }

  async listUpdates(options = {}) {
    const path = options.unreadOnly ? "/api/updates?unread=1" : "/api/updates";
    return this.library(path, {}, watchUpdateSchema.array());
  }

  async unreadUpdateCount() {
    return this.library("/api/updates/unread-count", {}, unreadCountSchema);
  }

  async markUpdateRead(id) {
    return this.library(
      `/api/updates/${encodeURIComponent(id)}/read`,
      { method: "POST" },
      watchUpdateSchema,
    );
  }

  async markAllUpdatesRead() {
    await this.library("/api/updates/read-all", { method: "POST" });
    return true;
  }

  // Settings are stored per visitor, the same identity the library uses.
  async getProfile() {
    return this.library("/api/settings/profile", {}, profileSchema);
  }

  async saveProfile(profile) {
    return this.library(
      "/api/settings/profile",
      { method: "PUT", body: JSON.stringify(profile) },
      profileSchema,
    );
  }

  async getPreferences() {
    return this.library("/api/settings/preferences", {}, userPreferencesSchema);
  }

  async savePreferences(preferences) {
    return this.library(
      "/api/settings/preferences",
      { method: "PUT", body: JSON.stringify(preferences) },
      userPreferencesSchema,
    );
  }

  async getAssistantSettings() {
    return this.library("/api/settings/assistant", {}, assistantSettingsSchema);
  }

  async saveAssistantSettings(settings) {
    return this.library(
      "/api/settings/assistant",
      { method: "PUT", body: JSON.stringify(settings) },
      assistantSettingsSchema,
    );
  }

  async getNotificationSettings() {
    return this.library(
      "/api/settings/notifications",
      {},
      notificationSettingsSchema,
    );
  }

  async saveNotificationSettings(settings) {
    return this.library(
      "/api/settings/notifications",
      { method: "PUT", body: JSON.stringify(settings) },
      notificationSettingsSchema,
    );
  }

  async listRememberedPreferences() {
    return this.library(
      "/api/settings/remembered",
      {},
      rememberedPreferenceSchema.array(),
    );
  }

  async deleteRememberedPreference(id) {
    await this.library(`/api/settings/remembered/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return true;
  }

  async forgetAllRememberedPreferences() {
    await this.library("/api/settings/remembered", { method: "DELETE" });
    return true;
  }

  async getTripPreferences(tripId) {
    return this.library(
      `/api/trips/${encodeURIComponent(tripId)}/preferences`,
      {},
      tripPreferenceSchema.nullable(),
    );
  }

  async saveTripPreferences(preferences) {
    const parsed = tripPreferenceSchema.parse(preferences);
    return this.library(
      `/api/trips/${encodeURIComponent(parsed.tripId)}/preferences`,
      { method: "PUT", body: JSON.stringify(parsed) },
      tripPreferenceSchema,
    );
  }

  async exportData() {
    return this.library("/api/data/export");
  }

  async deleteAllData() {
    await this.library("/api/data", { method: "DELETE" });
    return true;
  }

  async submitContact(submission) {
    return this.library("/api/contact", {
      method: "POST",
      body: JSON.stringify(submission),
    });
  }

  async listTrips() {
    const overrides = this.overrides();
    return (await this.listRuns())
      .map((run) => ({
        ...tripFromRun(run),
        ...(overrides[run.runId] ?? {}),
      }))
      .filter((trip) => !overrides[trip.id]?.archived);
  }

  // Runs live on the server, so hiding one is a local list change only.
  async archiveTrip(id) {
    this.setOverride(id, { ...(this.overrides()[id] ?? {}), archived: true });
    return true;
  }

  async deleteTrip(id) {
    return this.archiveTrip(id);
  }

  async restoreTrip(trip) {
    const next = { ...(this.overrides()[trip.id] ?? {}) };
    delete next.archived;
    this.setOverride(trip.id, next);
    return trip;
  }

  async getTrip(id) {
    if (!isRunId(id)) return super.getTrip(id);
    try {
      const run = await this.getRun(id);
      if (!run.request) {
        const listed = (await this.listRuns()).find(
          (entry) => entry.runId === id,
        );
        if (!listed?.request) return super.getTrip(id);
        return {
          ...tripFromRun({ ...run, request: listed.request }),
          ...(this.overrides()[id] ?? {}),
        };
      }
      return { ...tripFromRun(run), ...(this.overrides()[id] ?? {}) };
    } catch (error) {
      if (error.status === 404) return undefined;
      throw error;
    }
  }

  async updateTrip(trip) {
    this.setOverride(trip.id, {
      ...(this.overrides()[trip.id] ?? {}),
      title: trip.title,
      departureDate: trip.departureDate,
      returnDate: trip.returnDate,
      travelers: trip.travelers,
      budget: trip.budget,
      destination: trip.destination,
      itinerary: trip.itinerary,
    });
    return trip;
  }

  // Re-opening a finished trip needs no stream; the stored result is enough.
  async latestCompletedRun() {
    const runs = await this.listRuns();
    return runs.find((run) => run.result?.final) ?? null;
  }

  // The places, weather and money the agents actually produced for a run.
  async getTripEntities(runId) {
    const stages = await this.listStages(runId, { workspace: true });
    return {
      ...entitiesFromStages(stages),
      stageRecords: stages.map(({ stage, status, durationMs, summary }) => ({
        stage,
        status,
        durationMs,
        summary,
      })),
    };
  }

  async getHomeWeather() {
    try {
      const run = await this.latestCompletedRun();
      if (!run) return null;
      const entities = await this.getTripEntities(run.runId);
      const day = entities.weatherDays[0];
      if (!day) return null;
      return {
        city: run.request.destination.city,
        temperatureC: Math.round(day.maxC),
        summary: `${day.date} · ${day.summary} · ${entities.weatherSource === "fixtures" ? "sample weather" : (entities.weatherSource ?? "source unknown")}`,
      };
    } catch {
      return null;
    }
  }

  // History cards come from the attractions agent, not a fixture feed.
  async listDiscoveries(trip) {
    const run = trip
      ? isRunId(trip.id) && { runId: trip.id, request: trip }
      : await this.latestCompletedRun();
    if (!run) return [];
    const entities = await this.getTripEntities(run.runId);
    const places = [
      ...entities.stays.map((stay) => ({ ...stay, type: "stay" })),
      ...(entities.mappedStays ?? []),
      ...(entities.dining?.data?.places ?? []),
      ...entities.attractions.map((place) => ({
        ...place,
        type: "attraction",
      })),
    ];
    if (!places.length) return [];
    return places.map((place) => ({
      id: place.id,
      tripId: run.runId,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      type: place.type,
      image: place.image || placePhoto(place.name)?.image,
      source: place.source,
      sourceUrl: place.sourceUrl,
      description: place.description,
      category:
        place.type === "stay"
          ? `Stay · ${place.area ?? run.request.destination.city}`
          : run.request.destination.city,
    }));
  }

  async createTrip(trip) {
    return super.createTrip(trip);
  }

  // The chat list is the run history, not a separate mock store.
  async listChatThreads() {
    const overrides = this.overrides();
    return (await this.listRuns())
      .filter((run) => !overrides[run.runId]?.chatHidden)
      .map((run) => ({
        id: run.runId,
        tripId: run.runId,
        title:
          overrides[run.runId]?.chatTitle ??
          `${run.request.origin.city} → ${run.request.destination.city}`,
        updatedAt: run.finishedAt ?? run.createdAt,
      }));
  }

  // Rename and delete are local list changes; the run itself stays on the server.
  async updateChatThread(thread) {
    this.setOverride(thread.id, {
      ...(this.overrides()[thread.id] ?? {}),
      chatTitle: thread.title,
    });
    return thread;
  }

  async deleteChatThread(id) {
    this.setOverride(id, {
      ...(this.overrides()[id] ?? {}),
      chatHidden: true,
    });
    return true;
  }

  async addChatMessage(message) {
    if (!isRunId(message.tripId)) return super.addChatMessage(message);
    return this.addNote(message);
  }

  async getChatThread(id) {
    if (!isRunId(id)) return super.getChatThread(id);
    return (await this.listChatThreads()).find((thread) => thread.id === id);
  }

  async listChats(tripId) {
    if (tripId && !isRunId(tripId)) return super.listChats(tripId);
    const runs = await this.listRuns();
    const chosen = tripId ? runs.filter((run) => run.runId === tripId) : runs;
    return chosen.flatMap((run) => {
      const request = run.request;
      const final = run.result?.final;
      const asked = {
        id: `${run.runId}-ask`,
        tripId: run.runId,
        role: "user",
        content: `Plan ${request.departureDate} to ${request.returnDate} in ${request.destination.city} for ${request.travelers} traveler(s), ${Math.round(request.budget).toLocaleString("en-IN")} ${request.currency}.`,
        createdAt: run.createdAt,
      };
      const answer = {
        id: `${run.runId}-answer`,
        tripId: run.runId,
        role: "assistant",
        content: final?.itinerary
          ? `I ran the pipeline: ${final.itinerary.days.length} day(s) planned and ${final.status === "complete" ? "verified" : "partially verified"}. ${final.repairs?.length ? `${final.repairs.length} reference(s) were rejected by the critic and repaired.` : "The critic passed every item."}`
          : `The run ended as ${run.status}${run.failure?.message ? `: ${run.failure.message}` : "."}`,
        createdAt: run.finishedAt ?? run.createdAt,
      };
      return [...[asked, answer], ...this.notesFor(run.runId)].sort(
        (first, second) => first.createdAt.localeCompare(second.createdAt),
      );
    });
  }
}

// Provides mock client frontend utilities.
import {
  agentSchema,
  bookingSchema,
  collectionSchema,
  contactSubmissionSchema,
  discoverySchema,
  guideSchema,
  notificationSchema,
  runScenarioSchema,
  runIdSchema,
  savedPlaceSchema,
  transportOptionSchema,
  tripSchema,
  tripPreferenceSchema,
  profileSchema,
  assistantSettingsSchema,
  notificationSettingsSchema,
  rememberedPreferenceSchema,
  shareLinkSchema,
  tripInviteSchema,
  userPreferencesSchema,
  agentWatchSchema,
  watchCreateSchema,
  watchTargetSchema,
  watchUpdateSchema,
  chatMessageSchema,
  chatThreadSchema,
} from "@trippilot/shared/schemas";
import watchCities from "@trippilot/shared/fixtures/cities";
import { z } from "zod";
import {
  fixtureBookings,
  fixtureChats,
  fixtureChatThreads,
  fixtureCollections,
  fixtureGuides,
  fixtureNotifications,
  fixturePlaces,
  fixturePreferences,
  fixtureSavedPlaces,
  fixtureTransportOptions,
  fixtureTrips,
  fixtureUpdates,
  fixtureWatches,
} from "../mock/fixtures";
import { mockTripMediaStore } from "../media/mock-media-store.js";

// Mirrors the backend fixtures so the offline demo reads the same.
const mockEvents = [
  {
    id: "fixture-goa-sunset",
    name: "Sunset Sessions at Chapora",
    date: "2027-04-02",
    time: "18:30",
    venue: "Chapora Fort",
    city: "Goa",
    url: "https://www.ticketmaster.com/discover",
    imageUrl: null,
  },
  {
    id: "fixture-goa-art-walk",
    name: "Fontainhas Art Walk",
    date: "2027-04-03",
    time: "10:00",
    venue: "Fontainhas",
    city: "Goa",
    url: "https://www.ticketmaster.com/discover",
    imageUrl: null,
  },
  {
    id: "fixture-blr-market",
    name: "Weekend Design Market",
    date: "2027-04-03",
    time: "11:00",
    venue: "Jayamahal Palace",
    city: "Bengaluru",
    url: "https://www.ticketmaster.com/discover",
    imageUrl: null,
  },
];
import { randomDelay, replayRunEvents } from "../run/replay";
import { runScenarioEvents } from "../run/scenarios";
import { cityGuides } from "@trippilot/shared/city-guides";
const STORE_KEY = "trippilot.mock-data.v1";
const entityIdSchema = z.string().min(1);
const searchQuerySchema = z.string().trim().max(200);
const fixtureDiscoveries = discoverySchema.array().parse([
  {
    id: "eat-palem",
    name: "Palem Kitchen",
    lat: 15.497,
    lng: 73.827,
    type: "restaurant",
    image: "/images/landing/guide-goa.webp",
    category: "Coastal Indian",
    rating: 4.8,
    priceLevel: 2,
  },
  {
    id: "eat-fishermans",
    name: "Fisherman’s Wharf",
    lat: 15.458,
    lng: 73.81,
    type: "restaurant",
    image: "/images/landing/guide-lisbon.webp",
    category: "Goan · Seafood",
    rating: 4.7,
    priceLevel: 3,
  },
  {
    id: "eat-cafe-basil",
    name: "Cafe Basil",
    lat: 15.501,
    lng: 73.828,
    type: "restaurant",
    image: "/images/landing/guide-kyoto.webp",
    category: "Cafe · Bakery",
    rating: 4.6,
    priceLevel: 2,
  },
  {
    id: "experience-fontainhas",
    name: "Old Goa by foot",
    lat: 15.499,
    lng: 73.829,
    type: "attraction",
    image: "/images/landing/guide-hampi.webp",
    category: "Heritage walk",
    rating: 4.9,
    priceLevel: 1,
  },
  {
    id: "experience-dona-paula",
    name: "Dona Paula sunset",
    lat: 15.458,
    lng: 73.803,
    type: "attraction",
    image: "/images/landing/hero-bali.webp",
    category: "Coastal lookout",
    rating: 4.8,
    priceLevel: 1,
  },
  {
    id: "experience-spice",
    name: "Spice farm lunch",
    lat: 15.44,
    lng: 73.98,
    type: "attraction",
    image: "/images/landing/hero-positano.webp",
    category: "Nature · Food",
    rating: 4.7,
    priceLevel: 2,
  },
]);
const allGuides = guideSchema.array().parse([...fixtureGuides, ...cityGuides]);
const mockStateSchema = z.object({
  trips: tripSchema.array(),
  archivedTripIds: z.array(z.string().min(1)).default([]),
  chats: chatMessageSchema.array(),
  chatThreads: chatThreadSchema.array().default(fixtureChatThreads),
  saved: savedPlaceSchema.array(),
  collections: collectionSchema.array(),
  guides: guideSchema.array(),
  transportOptions: transportOptionSchema.array(),
  bookings: bookingSchema.array(),
  updates: watchUpdateSchema.array(),
  agents: agentSchema.array().default([]),
  watches: agentWatchSchema.array(),
  notifications: notificationSchema.array(),
  preferences: userPreferencesSchema,
  profile: profileSchema,
  assistant: assistantSettingsSchema,
  notificationSettings: notificationSettingsSchema,
  rememberedPreferences: rememberedPreferenceSchema.array().default([]),
  tripPreferences: tripPreferenceSchema.array().default([]),
  shareLinks: shareLinkSchema.array().default([]),
  invites: tripInviteSchema.array().default([]),
  contacts: contactSubmissionSchema.array().default([]),
});
function createInitialState() {
  return {
    trips: fixtureTrips,
    archivedTripIds: [],
    chats: fixtureChats,
    chatThreads: fixtureChatThreads,
    saved: fixtureSavedPlaces,
    collections: fixtureCollections,
    guides: allGuides,
    transportOptions: fixtureTransportOptions,
    bookings: fixtureBookings,
    updates: fixtureUpdates,
    agents: [],
    watches: fixtureWatches,
    notifications: fixtureNotifications,
    preferences: fixturePreferences,
    profile: profileSchema.parse({
      name: "TripPilot traveler",
      homeCity: "Bengaluru",
      homeAddress: "",
      workAddress: "",
      updatedAt: new Date().toISOString(),
    }),
    assistant: assistantSettingsSchema.parse({
      name: "TripPilot",
      tone: "friendly",
      proactivity: "balanced",
      confirmBeforeSaving: true,
      updatedAt: new Date().toISOString(),
    }),
    notificationSettings: notificationSettingsSchema.parse({
      priceAlerts: { inApp: true, email: true },
      weatherAlerts: { inApp: true, email: false },
      tripReminders: { inApp: true, email: true },
      productNews: { inApp: false, email: false },
      updatedAt: new Date().toISOString(),
    }),
    rememberedPreferences: [],
    tripPreferences: [],
    shareLinks: [],
    invites: [],
    contacts: [],
  };
}
export class MockApiClient {
  state() {
    if (typeof window === "undefined") return createInitialState();
    try {
      const stored = window.localStorage.getItem(STORE_KEY);
      if (stored) return mockStateSchema.parse(JSON.parse(stored));
    } catch {
      window.localStorage.removeItem(STORE_KEY);
    }
    const initial = createInitialState();
    this.persist(initial);
    return initial;
  }
  persist(state) {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    }
  }
  mutate(change) {
    const state = this.state();
    const result = change(state);
    this.persist(state);
    return result;
  }
  async startRun(scenario) {
    const parsedScenario = runScenarioSchema.parse(scenario);
    const runId = globalThis.crypto?.randomUUID?.() ?? `mock-${Date.now()}`;
    return { runId, scenario: parsedScenario };
  }
  // Same contract as the live client: one call starts a trip and its run.
  async startTrip(request, scenario = "happy") {
    const now = new Date().toISOString();
    const trip = tripSchema.parse({
      id: `trip-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
      title: `${request.destination.city} trip`,
      ...request,
      status: "planning",
      placeIds: [],
      updatedAt: now,
    });
    await this.createTrip(trip);
    const run = await this.startRun(scenario);
    return { tripId: trip.id, runId: run.runId, scenario: run.scenario };
  }
  async subscribeToRun(runId, scenario, onEvent, signal) {
    const parsedRunId = runIdSchema.parse(runId);
    const parsedScenario = runScenarioSchema.parse(scenario);
    const events = runScenarioEvents(parsedScenario, parsedRunId);
    await replayRunEvents(
      events,
      (event) => {
        if (event.runId === parsedRunId) onEvent(event);
      },
      () => randomDelay(120, 320),
      () => Boolean(signal?.aborted),
    );
  }
  async listRuns() {
    return this.state().trips.map((trip) => ({
      runId: trip.id,
      status: trip.status === "ready" ? "completed" : "running",
      createdAt: trip.updatedAt,
      finishedAt: trip.updatedAt,
      request: {
        origin: trip.origin,
        destination: trip.destination,
        departureDate: trip.departureDate,
        returnDate: trip.returnDate,
        travelers: trip.travelers,
        budget: trip.budget,
        currency: trip.currency,
      },
      result: trip.itinerary
        ? {
            final: {
              itinerary: trip.itinerary,
              breakdown: null,
              warnings: [],
              repairs: [],
              missing: [],
            },
          }
        : null,
      failure: null,
    }));
  }
  async getTripEntities() {
    return null;
  }
  async listTrips() {
    const state = this.state();
    return state.trips.filter(
      (trip) => !state.archivedTripIds.includes(trip.id),
    );
  }
  async createTrip(trip) {
    const parsed = tripSchema.parse(trip);
    return this.mutate((state) => {
      state.trips = [
        parsed,
        ...state.trips.filter((item) => item.id !== parsed.id),
      ];
      if (!state.chatThreads.some((thread) => thread.tripId === parsed.id)) {
        state.chatThreads.unshift(
          chatThreadSchema.parse({
            id: parsed.id,
            tripId: parsed.id,
            title: parsed.title,
            updatedAt: parsed.updatedAt,
          }),
        );
      }
      return parsed;
    });
  }
  async getTrip(id) {
    const parsedId = entityIdSchema.parse(id);
    return this.state().trips.find((trip) => trip.id === parsedId);
  }
  async updateTrip(trip) {
    const parsed = tripSchema.parse(trip);
    return this.mutate((state) => {
      const previous = state.trips.find((item) => item.id === parsed.id);
      state.trips = [
        parsed,
        ...state.trips.filter((item) => item.id !== parsed.id),
      ];
      const thread = state.chatThreads.find(
        (item) => item.tripId === parsed.id,
      );
      if (thread && previous && thread.title === previous.title)
        thread.title = parsed.title;
      return parsed;
    });
  }
  async archiveTrip(id) {
    const parsedId = entityIdSchema.parse(id);
    return this.mutate((state) => {
      const trip = state.trips.find((item) => item.id === parsedId);
      if (trip && !state.archivedTripIds.includes(parsedId)) {
        state.archivedTripIds.push(parsedId);
      }
      return trip;
    });
  }
  async deleteTrip(id) {
    const parsedId = entityIdSchema.parse(id);
    return this.mutate((state) => {
      const trip = state.trips.find((item) => item.id === parsedId);
      state.trips = state.trips.filter((item) => item.id !== parsedId);
      state.archivedTripIds = state.archivedTripIds.filter(
        (item) => item !== parsedId,
      );
      return trip;
    });
  }
  async restoreTrip(trip) {
    const parsed = tripSchema.parse(trip);
    return this.mutate((state) => {
      state.archivedTripIds = state.archivedTripIds.filter(
        (id) => id !== parsed.id,
      );
      state.trips = [
        parsed,
        ...state.trips.filter((item) => item.id !== parsed.id),
      ];
      return parsed;
    });
  }
  async listChats(tripId) {
    const parsedTripId = tripId ? entityIdSchema.parse(tripId) : undefined;
    return this.state().chats.filter(
      (message) => !parsedTripId || message.tripId === parsedTripId,
    );
  }
  async listChatThreads() {
    return this.state().chatThreads;
  }
  async getChatThread(id) {
    const parsedId = entityIdSchema.parse(id);
    return this.state().chatThreads.find((thread) => thread.id === parsedId);
  }
  async updateChatThread(thread) {
    const parsed = chatThreadSchema.parse(thread);
    return this.mutate((state) => {
      state.chatThreads = [
        parsed,
        ...state.chatThreads.filter((item) => item.id !== parsed.id),
      ];
      return parsed;
    });
  }
  async deleteChatThread(id) {
    const parsedId = entityIdSchema.parse(id);
    return this.mutate((state) => {
      state.chatThreads = state.chatThreads.filter(
        (thread) => thread.id !== parsedId,
      );
    });
  }
  async addChatMessage(message) {
    const parsed = chatMessageSchema.parse(message);
    return this.mutate((state) => {
      state.chats.push(parsed);
      const thread = state.chatThreads.find(
        (item) => item.id === parsed.tripId,
      );
      if (thread) thread.updatedAt = parsed.createdAt;
      return parsed;
    });
  }
  async listSaved() {
    return this.state().saved;
  }
  async listDiscoveries() {
    return fixtureDiscoveries;
  }
  async saveItem(item) {
    const parsed = savedPlaceSchema.parse(item);
    return this.mutate((state) => {
      state.saved = [
        parsed,
        ...state.saved.filter((place) => place.id !== parsed.id),
      ];
      return parsed;
    });
  }
  async removeSavedItem(id) {
    const parsedId = entityIdSchema.parse(id);
    return this.mutate((state) => {
      state.saved = state.saved.filter((place) => place.id !== parsedId);
    });
  }
  async getHomeWeather() {
    return { city: "Goa", temperatureC: 29, summary: "Mostly sunny" };
  }
  async listCollections() {
    return this.state().collections;
  }
  async listTransportOptions() {
    return this.state().transportOptions;
  }
  async listTripMedia(tripId) {
    return mockTripMediaStore.list(entityIdSchema.parse(tripId));
  }
  async uploadTripMedia(tripId, file) {
    return mockTripMediaStore.add(entityIdSchema.parse(tripId), file);
  }
  async deleteTripMedia(id) {
    await mockTripMediaStore.remove(entityIdSchema.parse(id));
    return true;
  }
  async listBookings(tripId) {
    const bookings = this.state().bookings;
    return tripId
      ? bookings.filter((booking) => booking.tripId === tripId)
      : bookings;
  }
  async addBooking(booking) {
    const parsed = bookingSchema.parse(booking);
    return this.mutate((state) => {
      state.bookings = [
        parsed,
        ...state.bookings.filter((item) => item.id !== parsed.id),
      ];
      return parsed;
    });
  }
  async listUpdates(options = {}) {
    const updates = this.state().updates.map((update) => ({
      ...update,
      title: update.title.startsWith("Demo sample")
        ? update.title
        : `Demo sample · ${update.title}`,
    }));
    return options.unreadOnly
      ? updates.filter((update) => !update.read)
      : updates;
  }
  async unreadUpdateCount() {
    return {
      count: this.state().updates.filter((update) => !update.read).length,
    };
  }
  async markUpdateRead(id) {
    let updated = null;
    this.mutate((state) => {
      state.updates = state.updates.map((update) => {
        if (update.id !== id) return update;
        updated = { ...update, read: true };
        return updated;
      });
    });
    return updated;
  }
  async watchCapabilities() {
    return {
      weatherAvailable: false,
      schedulerEnabled: false,
      tickMs: 60_000,
      rainThresholdMm: 2,
      persistent: false,
    };
  }
  async listWatchChecks() {
    return [];
  }
  async listWatches() {
    return this.state().watches;
  }
  async createWatch(input) {
    const parsed = watchCreateSchema.parse(input);
    const stamp = new Date().toISOString();
    let target = parsed.target;
    if ("place" in target) {
      const { place, ...details } = target;
      const query = place.city
        .toLowerCase()
        .split(",")
        .map((part) => part.trim())
        .join(", ");
      const match = watchCities.find(
        (entry) =>
          (entry.city.toLowerCase() === query ||
            entry.displayName.toLowerCase() === query) &&
          (!place.country ||
            entry.country.toLowerCase() === place.country.toLowerCase()),
      );
      if (!match) {
        throw new Error(
          "This city isn't available in the offline demo. Try Jaipur, Goa, or Bengaluru.",
        );
      }
      target = watchTargetSchema.parse({
        ...details,
        lat: match.lat,
        lng: match.lng,
        placeName: match.city,
      });
    }
    const label =
      parsed.label ||
      (target.type === "flight-price"
        ? `${target.origin.city} to ${target.destination.city} flights`
        : [
            target.type === "weather-alert" ? "Rain alert" : "New places",
            target.placeName,
          ]
            .filter(Boolean)
            .join(" · "));
    const watch = agentWatchSchema.parse({
      id: `watch-${Math.random().toString(36).slice(2, 10)}`,
      kind: parsed.kind,
      label,
      ...(parsed.tripId ? { tripId: parsed.tripId } : {}),
      schedule: parsed.schedule,
      intervalMinutes: parsed.intervalMinutes ?? null,
      status: "active",
      active: true,
      target,
      baseline: null,
      lastCheckedAt: null,
      nextCheckAt: null,
      lastError: null,
      createdAt: stamp,
      updatedAt: stamp,
    });
    this.mutate((state) => {
      state.watches = [watch, ...state.watches];
    });
    return watch;
  }
  async setWatchStatus(id, status) {
    let updated = null;
    this.mutate((state) => {
      state.watches = state.watches.map((watch) => {
        if (watch.id !== id) return watch;
        updated = agentWatchSchema.parse({
          ...watch,
          status,
          active: status === "active",
          updatedAt: new Date().toISOString(),
        });
        return updated;
      });
    });
    return updated;
  }
  async deleteWatch(id) {
    this.mutate((state) => {
      state.watches = state.watches.filter((watch) => watch.id !== id);
      state.updates = state.updates.filter((update) => update.watchId !== id);
    });
    return true;
  }
  async listWatchResults(id) {
    return (await this.listUpdates()).filter((update) => update.watchId === id);
  }
  async listNotifications() {
    return this.state().notifications;
  }
  async getPreferences() {
    return this.state().preferences;
  }
  async savePreferences(preferences) {
    const parsed = userPreferencesSchema.parse(preferences);
    return this.mutate((state) => {
      state.preferences = parsed;
      return parsed;
    });
  }
  async getTripPreferences(tripId) {
    const parsedId = entityIdSchema.parse(tripId);
    return (
      this.state().tripPreferences.find((item) => item.tripId === parsedId) ??
      null
    );
  }
  async saveTripPreferences(preferences) {
    const parsed = tripPreferenceSchema.parse(preferences);
    return this.mutate((state) => {
      state.tripPreferences = [
        parsed,
        ...state.tripPreferences.filter(
          (item) => item.tripId !== parsed.tripId,
        ),
      ];
      return parsed;
    });
  }
  async getShareLink(tripId) {
    const parsedId = entityIdSchema.parse(tripId);
    return (
      this.state().shareLinks.find(
        (link) => link.tripId === parsedId && link.active,
      ) ?? null
    );
  }
  async createShareLink(tripId) {
    const parsedId = entityIdSchema.parse(tripId);
    const token = `share-${parsedId}-${Math.random().toString(36).slice(2, 10)}`;
    const link = shareLinkSchema.parse({
      tripId: parsedId,
      token,
      active: true,
      createdAt: new Date().toISOString(),
    });
    this.mutate((state) => {
      state.shareLinks = [
        ...state.shareLinks.filter((item) => item.tripId !== parsedId),
        link,
      ];
    });
    return link;
  }
  async revokeShareLink(tripId) {
    const parsedId = entityIdSchema.parse(tripId);
    this.mutate((state) => {
      state.shareLinks = state.shareLinks.map((link) =>
        link.tripId === parsedId
          ? { ...link, active: false, revokedAt: new Date().toISOString() }
          : link,
      );
    });
    return true;
  }
  async getSharedTrip(token) {
    const parsedToken = z.string().min(8).parse(token);
    const link = this.state().shareLinks.find(
      (item) => item.token === parsedToken && item.active,
    );
    if (!link) return null;
    const trip = this.state().trips.find((item) => item.id === link.tripId);
    if (!trip) return null;
    const breakdown = trip.breakdown ?? null;
    return {
      tripId: trip.id,
      origin: trip.origin,
      destination: trip.destination,
      departureDate: trip.departureDate,
      returnDate: trip.returnDate,
      travelers: trip.travelers,
      itinerary: trip.itinerary ?? null,
      cost: breakdown
        ? {
            total: breakdown.total ?? 0,
            budget: breakdown.budget ?? trip.budget,
            currency: breakdown.currency ?? trip.currency ?? "INR",
          }
        : null,
      updatedAt: trip.updatedAt,
    };
  }
  async listInvites(tripId) {
    const parsedId = entityIdSchema.parse(tripId);
    return this.state().invites.filter((invite) => invite.tripId === parsedId);
  }
  async inviteToTrip(tripId, { email, role } = {}) {
    const parsedId = entityIdSchema.parse(tripId);
    const parsedEmail = z.email().trim().toLowerCase().parse(email);
    const parsedRole = z.enum(["viewer", "editor"]).parse(role);
    const invite = tripInviteSchema.parse({
      id: `invite-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tripId: parsedId,
      email: parsedEmail,
      role: parsedRole,
      invitedBy: "you@trippilot.app",
      status: "pending",
      createdAt: new Date().toISOString(),
    });
    this.mutate((state) => {
      state.invites = [...state.invites, invite];
    });
    return invite;
  }
  async updateInviteRole(inviteId, role) {
    const parsedRole = z.enum(["viewer", "editor"]).parse(role);
    this.mutate((state) => {
      state.invites = state.invites.map((invite) =>
        invite.id === inviteId ? { ...invite, role: parsedRole } : invite,
      );
    });
    return true;
  }
  async removeInvite(inviteId) {
    this.mutate((state) => {
      state.invites = state.invites.filter((invite) => invite.id !== inviteId);
    });
    return true;
  }
  async acceptInvite(token) {
    z.string().min(8).parse(token);
    return {
      tripId: this.state().trips[0]?.id ?? "trip-bengaluru-goa",
      role: "viewer",
      status: "accepted",
    };
  }
  async updateBooking(booking) {
    const parsed = bookingSchema.parse(booking);
    return this.mutate((state) => {
      state.bookings = [
        parsed,
        ...state.bookings.filter((item) => item.id !== parsed.id),
      ];
      return parsed;
    });
  }
  async deleteBooking(id) {
    const parsedId = entityIdSchema.parse(id);
    this.mutate((state) => {
      state.bookings = state.bookings.filter((item) => item.id !== parsedId);
    });
    return true;
  }
  async getProfile() {
    return this.state().profile;
  }
  async saveProfile(profile) {
    const parsed = profileSchema.parse(profile);
    this.mutate((state) => {
      state.profile = parsed;
    });
    return parsed;
  }
  async getAssistantSettings() {
    return this.state().assistant;
  }
  async saveAssistantSettings(settings) {
    const parsed = assistantSettingsSchema.parse(settings);
    this.mutate((state) => {
      state.assistant = parsed;
    });
    return parsed;
  }
  async listRememberedPreferences() {
    return this.state().rememberedPreferences;
  }
  async deleteRememberedPreference(id) {
    this.mutate((state) => {
      state.rememberedPreferences = state.rememberedPreferences.filter(
        (item) => item.id !== id,
      );
    });
    return true;
  }
  async forgetAllRememberedPreferences() {
    this.mutate((state) => {
      state.rememberedPreferences = [];
    });
    return true;
  }
  async getNotificationSettings() {
    return this.state().notificationSettings;
  }
  async saveNotificationSettings(settings) {
    const parsed = notificationSettingsSchema.parse(settings);
    this.mutate((state) => {
      state.notificationSettings = parsed;
    });
    return parsed;
  }
  async exportData() {
    const state = this.state();
    return {
      exportedAt: new Date().toISOString(),
      trips: state.trips,
      bookings: state.bookings,
      preferences: state.preferences,
      profile: state.profile,
    };
  }
  async deleteAllData() {
    this.mutate((state) => {
      state.trips = [];
      state.bookings = [];
      state.saved = [];
      state.collections = [];
      state.rememberedPreferences = [];
      state.archivedTripIds = [];
      state.chats = [];
      state.chatThreads = [];
      state.transportOptions = [];
      state.watches = [];
      state.agents = [];
      state.updates = [];
      state.notifications = [];
      state.tripPreferences = [];
      state.shareLinks = [];
      state.invites = [];
      state.contacts = [];
      state.guides = [...allGuides];
      const defaults = createInitialState();
      state.profile = defaults.profile;
      state.assistant = defaults.assistant;
      state.preferences = defaults.preferences;
      state.notificationSettings = defaults.notificationSettings;
    });
    return true;
  }
  async listEvents({ city, from, to }) {
    const wanted = city?.toLocaleLowerCase();
    const events = mockEvents.filter(
      (event) =>
        event.city.toLocaleLowerCase() === wanted &&
        event.date >= from &&
        event.date <= to,
    );
    return {
      events,
      source: "fixtures",
      note: events.length
        ? null
        : `No listed events in ${city} for these dates.`,
    };
  }

  async extractReceipt() {
    // The same fixture the demo backend reads, so offline reviews match.
    return {
      provider: "Fontainhas Heritage House",
      date: "2027-03-01",
      amount: 8400,
      currency: "INR",
      confirmationCode: "FHH-77120",
      complete: true,
      sample: true,
    };
  }
  async listAgents() {
    return this.state().agents;
  }
  async createAgent(agent) {
    const parsed = agentSchema.parse(agent);
    this.mutate((state) => {
      state.agents = [parsed, ...state.agents];
    });
    return parsed;
  }
  async updateAgentStatus(id, status) {
    this.mutate((state) => {
      state.agents = state.agents.map((agent) =>
        agent.id === id ? { ...agent, status } : agent,
      );
    });
    return true;
  }
  async deleteAgent(id) {
    this.mutate((state) => {
      state.agents = state.agents.filter((agent) => agent.id !== id);
    });
    return true;
  }
  async markAllUpdatesRead() {
    this.mutate((state) => {
      state.updates = state.updates.map((update) => ({
        ...update,
        read: true,
      }));
    });
    return true;
  }
  async createCollection(input) {
    const parsed = collectionSchema.parse({
      id: `collection-${Math.random().toString(36).slice(2, 10)}`,
      name: input.name,
      description: input.description ?? "",
      placeIds: [],
      items: [],
      shareToken: null,
      updatedAt: new Date().toISOString(),
    });
    this.mutate((state) => {
      state.collections = [parsed, ...state.collections];
    });
    return parsed;
  }
  async updateCollection(id, patch) {
    let updated = null;
    this.mutate((state) => {
      state.collections = state.collections.map((collection) => {
        if (collection.id !== id) return collection;
        updated = collectionSchema.parse({
          ...collection,
          ...patch,
          updatedAt: new Date().toISOString(),
        });
        return updated;
      });
    });
    return updated;
  }
  async deleteCollection(id) {
    this.mutate((state) => {
      state.collections = state.collections.filter((item) => item.id !== id);
    });
    return true;
  }
  async addCollectionItem(id, item) {
    let updated = null;
    this.mutate((state) => {
      state.collections = state.collections.map((collection) => {
        if (collection.id !== id) return collection;
        const items = [
          ...collection.items,
          {
            id: `item-${Math.random().toString(36).slice(2, 10)}`,
            placeId: item.placeId,
            position: collection.items.length,
            name: item.name,
            lat: item.lat,
            lng: item.lng,
            type: item.type,
            ...(item.note ? { note: item.note } : {}),
          },
        ];
        updated = collectionSchema.parse({
          ...collection,
          items,
          placeIds: items.map((entry) => entry.placeId),
          updatedAt: new Date().toISOString(),
        });
        return updated;
      });
    });
    return updated;
  }
  async removeCollectionItem(id, itemId) {
    let updated = null;
    this.mutate((state) => {
      state.collections = state.collections.map((collection) => {
        if (collection.id !== id) return collection;
        const items = collection.items
          .filter((item) => item.id !== itemId)
          .map((item, position) => ({ ...item, position }));
        updated = collectionSchema.parse({
          ...collection,
          items,
          placeIds: items.map((entry) => entry.placeId),
          updatedAt: new Date().toISOString(),
        });
        return updated;
      });
    });
    return updated;
  }
  async reorderCollection(id, itemIds) {
    let updated = null;
    this.mutate((state) => {
      state.collections = state.collections.map((collection) => {
        if (collection.id !== id) return collection;
        const byId = new Map(collection.items.map((item) => [item.id, item]));
        const items = itemIds.map((itemId, position) => ({
          ...byId.get(itemId),
          position,
        }));
        updated = collectionSchema.parse({
          ...collection,
          items,
          placeIds: items.map((entry) => entry.placeId),
          updatedAt: new Date().toISOString(),
        });
        return updated;
      });
    });
    return updated;
  }
  async shareCollection(id) {
    const token = Math.random().toString(36).slice(2).padEnd(32, "0");
    this.mutate((state) => {
      state.collections = state.collections.map((collection) =>
        collection.id === id
          ? { ...collection, shareToken: token }
          : collection,
      );
    });
    return { token };
  }
  async getSharedCollection(token) {
    return (
      this.state().collections.find(
        (collection) => collection.shareToken === token,
      ) ?? null
    );
  }
  async listGuides() {
    return this.state().guides;
  }
  async searchGuides(query) {
    const needle = query.trim().toLocaleLowerCase();
    return this.state().guides.filter((guide) =>
      [guide.title, guide.summary, guide.destination.city]
        .join(" ")
        .toLocaleLowerCase()
        .includes(needle),
    );
  }
  async getGuide(slug) {
    return (
      this.state().guides.find(
        (guide) => guide.slug === slug && guide.status !== "draft",
      ) ?? null
    );
  }
  async createGuide(input) {
    const slug = input.title
      .toLocaleLowerCase()
      .replaceAll(/[^a-z0-9]+/g, "-")
      .replaceAll(/^-+|-+$/g, "");
    const guide = guideSchema.parse({
      id: `guide-${Math.random().toString(36).slice(2, 10)}`,
      slug,
      title: input.title,
      destination: input.destination,
      summary: input.summary,
      body: input.body ?? "",
      places: input.places ?? [],
      status: "draft",
      editable: true,
      publishedAt: null,
      updatedAt: new Date().toISOString(),
    });
    this.mutate((state) => {
      state.guides = [guide, ...state.guides];
    });
    return guide;
  }
  async updateGuide(id, patch) {
    let updated = null;
    this.mutate((state) => {
      state.guides = state.guides.map((guide) => {
        if (guide.id !== id) return guide;
        updated = guideSchema.parse({
          ...guide,
          ...patch,
          updatedAt: new Date().toISOString(),
        });
        return updated;
      });
    });
    return updated;
  }
  async setGuidePublished(id, published) {
    let updated = null;
    this.mutate((state) => {
      state.guides = state.guides.map((guide) => {
        if (guide.id !== id) return guide;
        updated = guideSchema.parse({
          ...guide,
          status: published ? "published" : "draft",
          publishedAt: guide.publishedAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        return updated;
      });
    });
    return updated;
  }
  async saveGuide(id) {
    const guide = this.state().guides.find((entry) => entry.id === id);
    this.mutate((state) => {
      for (const place of guide.places) {
        state.saved = [
          savedPlaceSchema.parse({
            id: place.id,
            name: place.name,
            lat: place.lat,
            lng: place.lng,
            type: "attraction",
            savedAt: new Date().toISOString(),
          }),
          ...state.saved.filter((entry) => entry.id !== place.id),
        ];
      }
    });
    return {
      saved: guide.places.length,
      placeIds: guide.places.map((p) => p.id),
    };
  }
  async search(query) {
    const normalized = searchQuerySchema.parse(query).toLocaleLowerCase();
    const state = this.state();
    return {
      trips: state.trips.filter((trip) =>
        `${trip.title} ${trip.destination.city}`
          .toLocaleLowerCase()
          .includes(normalized),
      ),
      places: state.saved.filter((place) =>
        place.name.toLocaleLowerCase().includes(normalized),
      ),
      guides: state.guides.filter((guide) =>
        `${guide.title} ${guide.destination.city}`
          .toLocaleLowerCase()
          .includes(normalized),
      ),
    };
  }
  async submitContact(submission) {
    const parsed = contactSubmissionSchema.parse(submission);
    return this.mutate((state) => {
      state.contacts.unshift(parsed);
      return parsed;
    });
  }
}
export { fixturePlaces };

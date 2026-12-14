// In-memory visitor settings; mirrors the Prisma store.
import { notFound } from "../api/library-memory.js";

const clone = (value) => structuredClone(value);

export function createMemorySettings() {
  const visitors = new Map();
  const tripPreferences = new Map();
  const tripKey = (visitorId, tripId) => `${visitorId}:${tripId}`;

  const record = (visitorId) => {
    if (!visitors.has(visitorId)) {
      visitors.set(visitorId, { remembered: [] });
    }
    return visitors.get(visitorId);
  };

  return {
    async getVisitorSetting(visitorId, key) {
      const value = record(visitorId)[key];
      return value === undefined ? null : clone(value);
    },

    async saveVisitorSetting(visitorId, key, value) {
      record(visitorId)[key] = clone(value);
      return clone(value);
    },

    async listRememberedPreferences(visitorId) {
      return clone(record(visitorId).remembered);
    },

    async deleteRememberedPreference(visitorId, id) {
      const current = record(visitorId).remembered;
      const next = current.filter((entry) => entry.id !== id);
      if (next.length === current.length) throw notFound();
      record(visitorId).remembered = next;
      return true;
    },

    async clearRememberedPreferences(visitorId) {
      record(visitorId).remembered = [];
      return true;
    },

    async getTripPreferences(visitorId, tripId) {
      const value = tripPreferences.get(tripKey(visitorId, tripId));
      return value === undefined ? null : clone(value);
    },

    async saveTripPreferences(visitorId, tripId, value) {
      tripPreferences.set(tripKey(visitorId, tripId), clone(value));
      return clone(value);
    },

    async deleteVisitorSettings(visitorId) {
      visitors.delete(visitorId);
      for (const key of [...tripPreferences.keys()]) {
        if (key.startsWith(`${visitorId}:`)) tripPreferences.delete(key);
      }
      return true;
    },
  };
}

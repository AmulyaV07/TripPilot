// Prisma-backed visitor settings; mirrors the in-memory store.
import { randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";

export function createPrismaSettings(prisma) {
  const load = (visitorId) =>
    prisma.visitorSettings.findUnique({ where: { visitorId } });

  return {
    async getVisitorSetting(visitorId, key) {
      const row = await load(visitorId);
      return row?.[key] ?? null;
    },

    async saveVisitorSetting(visitorId, key, value) {
      await prisma.visitorSettings.upsert({
        where: { visitorId },
        create: { visitorId, [key]: value },
        update: { [key]: value },
      });
      return value;
    },

    async listRememberedPreferences(visitorId) {
      return (await load(visitorId))?.remembered ?? [];
    },

    async deleteRememberedPreference(visitorId, id) {
      const row = await load(visitorId);
      const current = row?.remembered ?? [];
      const next = current.filter((entry) => entry.id !== id);
      if (next.length === current.length) throw notFound();
      await prisma.visitorSettings.update({
        where: { visitorId },
        data: { remembered: next },
      });
      return true;
    },

    async clearRememberedPreferences(visitorId) {
      await prisma.visitorSettings.upsert({
        where: { visitorId },
        create: { visitorId, remembered: [] },
        update: { remembered: [] },
      });
      return true;
    },

    async getTripPreferences(visitorId, tripId) {
      const row = await prisma.tripPreference.findUnique({
        where: { visitorId_tripId: { visitorId, tripId } },
      });
      return row?.data ?? null;
    },

    async saveTripPreferences(visitorId, tripId, value) {
      const row = await prisma.tripPreference.upsert({
        where: { visitorId_tripId: { visitorId, tripId } },
        create: {
          id: `trip-preference-${randomUUID()}`,
          visitorId,
          tripId,
          data: value,
        },
        update: { data: value },
      });
      return row.data;
    },

    async deleteVisitorSettings(visitorId) {
      await prisma.tripPreference.deleteMany({ where: { visitorId } });
      await prisma.visitorSettings.deleteMany({ where: { visitorId } });
      return true;
    },
  };
}

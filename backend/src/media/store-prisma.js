// Prisma-backed trip upload metadata; mirrors the in-memory store.
import { randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";

const iso = (value) => new Date(value).toISOString();
const toMedia = (row) => ({
  id: row.id,
  ownerId: row.ownerId,
  tripId: row.tripId,
  name: row.name,
  type: row.type,
  size: row.size,
  path: row.path,
  createdAt: iso(row.createdAt),
});

export function createPrismaMedia(prisma) {
  return {
    async listTripMedia(tripId) {
      const rows = await prisma.tripMedia.findMany({
        where: { tripId },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(toMedia);
    },

    async getMedia(id) {
      const row = await prisma.tripMedia.findUnique({ where: { id } });
      if (!row) throw notFound();
      return toMedia(row);
    },

    async createMedia(record) {
      const row = await prisma.tripMedia.create({
        data: { ...record, id: record.id ?? `media-${randomUUID()}` },
      });
      return toMedia(row);
    },

    async deleteMediaForOwner(ownerId) {
      const rows = await prisma.tripMedia.findMany({ where: { ownerId } });
      await prisma.tripMedia.deleteMany({ where: { ownerId } });
      return rows.map((row) => row.path);
    },

    async deleteMedia(id) {
      const row = await prisma.tripMedia.findUnique({ where: { id } });
      if (!row) throw notFound();
      await prisma.tripMedia.delete({ where: { id } });
      return true;
    },
  };
}

// In-memory trip upload metadata; mirrors the Prisma store.
import { randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";

const clone = (value) => structuredClone(value);

const toMedia = (row) => ({
  id: row.id,
  ownerId: row.ownerId,
  tripId: row.tripId,
  name: row.name,
  type: row.type,
  size: row.size,
  path: row.path,
  createdAt: row.createdAt,
});

export function createMemoryMedia({ clock = () => Date.now() } = {}) {
  const media = new Map();

  return {
    async listTripMedia(tripId) {
      return [...media.values()]
        .filter((item) => item.tripId === tripId)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map(clone)
        .map(toMedia);
    },

    async getMedia(id) {
      const item = media.get(id);
      if (!item) throw notFound();
      return toMedia(clone(item));
    },

    async createMedia(record) {
      const item = {
        ...clone(record),
        id: record.id ?? `media-${randomUUID()}`,
        createdAt: new Date(clock()).toISOString(),
      };
      media.set(item.id, item);
      return toMedia(clone(item));
    },

    async deleteMedia(id) {
      if (!media.has(id)) throw notFound();
      media.delete(id);
      return true;
    },

    // Returns the stored paths so the route can remove the bytes too.
    async deleteMediaForOwner(ownerId) {
      const paths = [];
      for (const [id, item] of media) {
        if (item.ownerId !== ownerId) continue;
        paths.push(item.path);
        media.delete(id);
      }
      return paths;
    },
  };
}

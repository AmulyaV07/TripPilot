// Prisma-backed library store; mirrors the in-memory contract.
import { randomUUID } from "node:crypto";
import {
  LibraryError,
  notFound,
  publicCollection,
  publicGuide,
  slugify,
} from "./library-memory.js";

const iso = (value) => (value ? new Date(value).toISOString() : null);

const toSavedPlace = (row) => ({
  id: row.id,
  ownerId: row.ownerId,
  placeId: row.placeId,
  name: row.name,
  lat: row.lat,
  lng: row.lng,
  type: row.type,
  note: row.note ?? undefined,
  image: row.image ?? undefined,
  sourceUrl: row.sourceUrl ?? undefined,
  savedAt: iso(row.savedAt),
});

const toCollection = (row) => ({
  id: row.id,
  ownerId: row.ownerId,
  name: row.name,
  description: row.description,
  shareToken: row.shareToken ?? null,
  items: (row.items ?? []).map((item) => ({
    id: item.id,
    placeId: item.placeId,
    position: item.position,
    name: item.name,
    lat: item.lat,
    lng: item.lng,
    type: item.type,
    note: item.note ?? undefined,
  })),
  placeIds: (row.items ?? []).map((item) => item.placeId),
  updatedAt: iso(row.updatedAt),
});

const toGuide = (row) => ({
  id: row.id,
  ownerId: row.ownerId ?? null,
  slug: row.slug,
  title: row.title,
  destination: row.destination,
  summary: row.summary,
  image: row.image ?? undefined,
  body: row.body,
  status: row.status,
  seeded: row.seeded,
  publishedAt: iso(row.publishedAt),
  updatedAt: iso(row.updatedAt),
  places: (row.places ?? []).map((place) => ({
    id: place.id,
    name: place.name,
    lat: place.lat,
    lng: place.lng,
    note: place.note,
    position: place.position,
  })),
});

const guideData = (input) => ({
  title: input.title,
  destination: input.destination,
  summary: input.summary,
  body: input.body ?? "",
  places: {
    create: (input.places ?? []).map((place, position) => ({
      id: place.id || `gp-${randomUUID()}`,
      position,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      note: place.note ?? "",
    })),
  },
});

export function createPrismaLibrary(prisma) {
  const include = { items: { orderBy: { position: "asc" } } };
  const guideInclude = { places: { orderBy: { position: "asc" } } };

  const readable = (guide, ownerId) =>
    guide && (guide.status === "published" || guide.ownerId === ownerId);

  return {
    async listSavedPlaces(ownerId) {
      const rows = await prisma.savedPlace.findMany({
        where: { ownerId },
        orderBy: { savedAt: "desc" },
      });
      return rows.map(toSavedPlace);
    },

    /* eslint-disable-next-line no-unused-vars */
    async getTrip(_id) {
      // Prisma implementation placeholder: trips not stored in DB yet.
      // Return null to indicate not found.
      return null;
    },

    async savePlace(ownerId, place) {
      const row = await prisma.savedPlace.upsert({
        where: { ownerId_placeId: { ownerId, placeId: place.placeId } },
        create: {
          id: `saved-${randomUUID()}`,
          ownerId,
          placeId: place.placeId,
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          type: place.type,
          note: place.note ?? null,
          image: place.image ?? null,
          sourceUrl: place.sourceUrl ?? null,
        },
        update: {
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          type: place.type,
          image: place.image ?? null,
          sourceUrl: place.sourceUrl ?? null,
        },
      });
      return toSavedPlace(row);
    },

    async removeSavedPlace(ownerId, placeId) {
      const { count } = await prisma.savedPlace.deleteMany({
        where: { ownerId, placeId },
      });
      if (!count) throw notFound();
      return true;
    },

    async listCollections(ownerId) {
      const rows = await prisma.collection.findMany({
        where: { ownerId },
        orderBy: { updatedAt: "desc" },
        include,
      });
      return rows.map((row) => publicCollection(toCollection(row)));
    },

    async createCollection(ownerId, input) {
      const row = await prisma.collection.create({
        data: {
          id: `collection-${randomUUID()}`,
          ownerId,
          name: input.name,
          description: input.description ?? "",
        },
        include,
      });
      return publicCollection(toCollection(row));
    },

    async updateCollection(ownerId, id, patch) {
      const found = await prisma.collection.findFirst({
        where: { id, ownerId },
      });
      if (!found) throw notFound();
      const row = await prisma.collection.update({
        where: { id },
        data: {
          ...(patch.name === undefined ? {} : { name: patch.name }),
          ...(patch.description === undefined
            ? {}
            : { description: patch.description }),
        },
        include,
      });
      return publicCollection(toCollection(row));
    },

    async deleteCollection(ownerId, id) {
      const { count } = await prisma.collection.deleteMany({
        where: { id, ownerId },
      });
      if (!count) throw notFound();
      return true;
    },

    async addCollectionItem(ownerId, id, item) {
      const found = await prisma.collection.findFirst({
        where: { id, ownerId },
      });
      if (!found) throw notFound();
      const count = await prisma.collectionItem.count({
        where: { collectionId: id },
      });
      await prisma.collectionItem
        .create({
          data: {
            id: `item-${randomUUID()}`,
            collectionId: id,
            position: count,
            placeId: item.placeId,
            name: item.name,
            lat: item.lat,
            lng: item.lng,
            type: item.type,
            note: item.note ?? null,
          },
        })
        .catch(() => {
          throw new LibraryError(
            "ALREADY_SAVED",
            409,
            "That place is already in the collection.",
          );
        });
      await prisma.collection.update({
        where: { id },
        data: { updatedAt: new Date() },
      });
      const row = await prisma.collection.findUnique({
        where: { id },
        include,
      });
      return publicCollection(toCollection(row));
    },

    async removeCollectionItem(ownerId, id, itemId) {
      const found = await prisma.collection.findFirst({
        where: { id, ownerId },
      });
      if (!found) throw notFound();
      const { count } = await prisma.collectionItem.deleteMany({
        where: { id: itemId, collectionId: id },
      });
      if (!count) throw notFound();
      const remaining = await prisma.collectionItem.findMany({
        where: { collectionId: id },
        orderBy: { position: "asc" },
      });
      for (const [index, item] of remaining.entries()) {
        await prisma.collectionItem.update({
          where: { id: item.id },
          data: { position: index },
        });
      }
      await prisma.collection.update({
        where: { id },
        data: { updatedAt: new Date() },
      });
      const row = await prisma.collection.findUnique({
        where: { id },
        include,
      });
      return publicCollection(toCollection(row));
    },

    async reorderCollection(ownerId, id, itemIds) {
      const found = await prisma.collection.findFirst({
        where: { id, ownerId },
        include,
      });
      if (!found) throw notFound();
      const current = new Set(found.items.map((item) => item.id));
      const complete =
        itemIds.length === current.size &&
        itemIds.every((itemId) => current.has(itemId));
      if (!complete) {
        throw new LibraryError(
          "INVALID_REORDER",
          400,
          "Send every item in the collection exactly once.",
        );
      }
      await prisma.$transaction(
        itemIds.map((itemId, position) =>
          prisma.collectionItem.update({
            where: { id: itemId },
            data: { position },
          }),
        ),
      );
      const row = await prisma.collection.findUnique({
        where: { id },
        include,
      });
      return publicCollection(toCollection(row));
    },

    async shareCollection(ownerId, id) {
      const found = await prisma.collection.findFirst({
        where: { id, ownerId },
      });
      if (!found) throw notFound();
      const token = found.shareToken ?? randomUUID().replaceAll("-", "");
      await prisma.collection.update({
        where: { id },
        data: { shareToken: token },
      });
      return { token };
    },

    async getCollectionByToken(token) {
      const row = await prisma.collection.findUnique({
        where: { shareToken: token },
        include,
      });
      return row ? publicCollection(toCollection(row)) : null;
    },

    async listGuides(ownerId) {
      const rows = await prisma.guide.findMany({
        where: { OR: [{ status: "published" }, { ownerId }] },
        orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
        include: guideInclude,
      });
      return rows.map((row) => publicGuide(toGuide(row), ownerId));
    },

    async searchGuides(ownerId, query) {
      const needle = query.trim().toLowerCase();
      const rows = await prisma.guide.findMany({
        where: {
          AND: [
            { OR: [{ status: "published" }, { ownerId }] },
            needle
              ? {
                  OR: [
                    { title: { contains: needle, mode: "insensitive" } },
                    { summary: { contains: needle, mode: "insensitive" } },
                  ],
                }
              : {},
          ],
        },
        orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
        include: guideInclude,
      });
      return rows.map((row) => publicGuide(toGuide(row), ownerId));
    },

    async getGuideBySlug(ownerId, slug) {
      const row = await prisma.guide.findUnique({
        where: { slug },
        include: guideInclude,
      });
      if (!readable(row, ownerId)) return null;
      return publicGuide(toGuide(row), ownerId);
    },

    async getGuideById(ownerId, id) {
      const row = await prisma.guide.findUnique({
        where: { id },
        include: guideInclude,
      });
      if (!row || row.ownerId !== ownerId) throw notFound();
      return publicGuide(toGuide(row), ownerId);
    },

    async createGuide(ownerId, input) {
      const base = slugify(input.title);
      let slug = base;
      for (
        let suffix = 2;
        await prisma.guide.findUnique({ where: { slug } });
        suffix += 1
      ) {
        slug = `${base}-${suffix}`;
      }
      const row = await prisma.guide.create({
        data: {
          id: `guide-${randomUUID()}`,
          ownerId,
          slug,
          status: "draft",
          seeded: false,
          ...guideData(input),
        },
        include: guideInclude,
      });
      return publicGuide(toGuide(row), ownerId);
    },

    async updateGuide(ownerId, id, patch) {
      const found = await prisma.guide.findFirst({ where: { id, ownerId } });
      if (!found) throw notFound();
      const row = await prisma.guide.update({
        where: { id },
        data: {
          ...(patch.title === undefined ? {} : { title: patch.title }),
          ...(patch.summary === undefined ? {} : { summary: patch.summary }),
          ...(patch.body === undefined ? {} : { body: patch.body }),
          ...(patch.destination === undefined
            ? {}
            : { destination: patch.destination }),
          ...(patch.places === undefined
            ? {}
            : {
                places: {
                  deleteMany: {},
                  create: patch.places.map((place, position) => ({
                    id: place.id || `gp-${randomUUID()}`,
                    position,
                    name: place.name,
                    lat: place.lat,
                    lng: place.lng,
                    note: place.note ?? "",
                  })),
                },
              }),
        },
        include: guideInclude,
      });
      return publicGuide(toGuide(row), ownerId);
    },

    async setGuideStatus(ownerId, id, status) {
      const found = await prisma.guide.findFirst({ where: { id, ownerId } });
      if (!found) throw notFound();
      const row = await prisma.guide.update({
        where: { id },
        data: {
          status,
          ...(status === "published"
            ? { publishedAt: found.publishedAt ?? new Date() }
            : {}),
        },
        include: guideInclude,
      });
      return publicGuide(toGuide(row), ownerId);
    },

    async saveGuidePlaces(ownerId, guideId) {
      const row = await prisma.guide.findUnique({
        where: { id: guideId },
        include: guideInclude,
      });
      if (!readable(row, ownerId)) throw notFound();
      const placeIds = [];
      for (const place of row.places) {
        await this.savePlace(ownerId, {
          placeId: place.id,
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          type: "attraction",
          note: place.note || `From the guide “${row.title}”.`,
        });
        placeIds.push(place.id);
      }
      return { saved: placeIds.length, placeIds };
    },

    async deleteLibraryForOwner(ownerId) {
      await prisma.guide.deleteMany({ where: { ownerId } });
      await prisma.collection.deleteMany({ where: { ownerId } });
      await prisma.savedPlace.deleteMany({ where: { ownerId } });
      return true;
    },

    async close() {},
  };
}

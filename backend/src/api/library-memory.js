// In-memory library store: saved places, collections and guides.
import { randomUUID } from "node:crypto";

export class LibraryError extends Error {
  constructor(code, statusCode, message) {
    super(message);
    this.name = "LibraryError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export const notFound = () =>
  new LibraryError("NOT_FOUND", 404, "That item does not exist.");

const clone = (value) => structuredClone(value);

export const publicCollection = (collection) => {
  const copy = clone(collection);
  delete copy.ownerId;
  return copy;
};

export const publicGuide = (guide, viewerId) => {
  const copy = clone(guide);
  delete copy.ownerId;
  delete copy.seeded;
  copy.editable = Boolean(viewerId && guide.ownerId === viewerId);
  return copy;
};

export const slugify = (title) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
    .slice(0, 60) || "guide";

export function createMemoryLibrary({
  seeds = [],
  clock = () => Date.now(),
} = {}) {
  const now = () => new Date(clock()).toISOString();
  const saved = new Map();
  const collections = new Map();
  const guides = new Map();
  const trips = new Map();
  for (const seed of seeds) guides.set(seed.id, clone(seed));

  // Seed demo trip for live mode
  const today = new Date().toISOString().slice(0, 10);
  trips.set("demo-trip", {
    id: "demo-trip",
    itinerary: {
      days: [
        {
          date: today,
          items: [
            {
              id: "stop-1",
              title: "Sample Stop",
              startTime: `${today}T09:00:00Z`,
              endTime: `${today}T10:00:00Z`,
              lat: 37.7749,
              lng: -122.4194,
            },
          ],
        },
      ],
    },
  });

  const ownedCollection = (ownerId, id) => {
    const collection = collections.get(id);
    if (!collection || collection.ownerId !== ownerId) throw notFound();
    return collection;
  };
  const ownedGuide = (ownerId, id) => {
    const guide = guides.get(id);
    if (!guide || guide.ownerId !== ownerId) throw notFound();
    return guide;
  };
  const readableGuide = (guide, ownerId) =>
    guide && (guide.status === "published" || guide.ownerId === ownerId);
  const sortedGuides = (ownerId) =>
    [...guides.values()]
      .filter((guide) => readableGuide(guide, ownerId))
      .sort((left, right) =>
        String(right.publishedAt ?? right.updatedAt).localeCompare(
          String(left.publishedAt ?? left.updatedAt),
        ),
      );

  return {
    async listSavedPlaces(ownerId) {
      return [...saved.values()]
        .filter((place) => place.ownerId === ownerId)
        .sort((left, right) => right.savedAt.localeCompare(left.savedAt))
        .map(clone);
    },

    async getTrip(id) {
      return trips.get(id) ?? null;
    },

    async getPlace(id) {
      // In demo mode, return placeholder location if not saved.
      const savedPlace = [...saved.values()].find((p) => p.placeId === id);
      if (savedPlace) {
        return {
          lat: savedPlace.lat,
          lng: savedPlace.lng,
          name: savedPlace.name,
          placeId: id,
        };
      }
      // Default placeholder for demo trips without saved place data.
      return { lat: 0, lng: 0, name: "Unknown Place", placeId: id };
    },

    async savePlace(ownerId, place) {
      const existing = [...saved.values()].find(
        (item) => item.ownerId === ownerId && item.placeId === place.placeId,
      );
      const record = {
        id: existing?.id ?? `saved-${randomUUID()}`,
        ownerId,
        placeId: place.placeId,
        name: place.name,
        lat: place.lat,
        lng: place.lng,
        type: place.type,
        note: place.note,
        image: place.image,
        sourceUrl: place.sourceUrl,
        savedAt: existing?.savedAt ?? place.savedAt ?? now(),
      };
      saved.set(record.id, record);
      return clone(record);
    },

    async removeSavedPlace(ownerId, placeId) {
      const record = [...saved.values()].find(
        (item) => item.ownerId === ownerId && item.placeId === placeId,
      );
      if (!record) throw notFound();
      saved.delete(record.id);
      return true;
    },

    async listCollections(ownerId) {
      return [...collections.values()]
        .filter((collection) => collection.ownerId === ownerId)
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .map(publicCollection);
    },

    async createCollection(ownerId, input) {
      const stamp = now();
      const collection = {
        id: `collection-${randomUUID()}`,
        ownerId,
        name: input.name,
        description: input.description ?? "",
        shareToken: null,
        items: [],
        placeIds: [],
        createdAt: stamp,
        updatedAt: stamp,
      };
      collections.set(collection.id, collection);
      return publicCollection(collection);
    },

    async updateCollection(ownerId, id, patch) {
      const collection = ownedCollection(ownerId, id);
      if (patch.name !== undefined) collection.name = patch.name;
      if (patch.description !== undefined)
        collection.description = patch.description;
      collection.updatedAt = now();
      return publicCollection(collection);
    },

    async deleteCollection(ownerId, id) {
      ownedCollection(ownerId, id);
      collections.delete(id);
      return true;
    },

    async addCollectionItem(ownerId, id, item) {
      const collection = ownedCollection(ownerId, id);
      if (collection.items.some((entry) => entry.placeId === item.placeId)) {
        throw new LibraryError(
          "ALREADY_SAVED",
          409,
          "That place is already in the collection.",
        );
      }
      collection.items.push({
        id: `item-${randomUUID()}`,
        ...item,
        position: collection.items.length,
      });
      collection.placeIds = collection.items.map((entry) => entry.placeId);
      collection.updatedAt = now();
      return publicCollection(collection);
    },

    async removeCollectionItem(ownerId, id, itemId) {
      const collection = ownedCollection(ownerId, id);
      const next = collection.items.filter((item) => item.id !== itemId);
      if (next.length === collection.items.length) throw notFound();
      collection.items = next.map((item, index) => ({
        ...item,
        position: index,
      }));
      collection.placeIds = collection.items.map((item) => item.placeId);
      collection.updatedAt = now();
      return publicCollection(collection);
    },

    async reorderCollection(ownerId, id, itemIds) {
      const collection = ownedCollection(ownerId, id);
      const current = new Map(collection.items.map((item) => [item.id, item]));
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
      collection.items = itemIds.map((itemId, index) => ({
        ...current.get(itemId),
        position: index,
      }));
      collection.updatedAt = now();
      return publicCollection(collection);
    },

    async shareCollection(ownerId, id) {
      const collection = ownedCollection(ownerId, id);
      collection.shareToken ??= randomUUID().replaceAll("-", "");
      collection.updatedAt = now();
      return { token: collection.shareToken };
    },

    async getCollectionByToken(token) {
      const collection = [...collections.values()].find(
        (entry) => entry.shareToken && entry.shareToken === token,
      );
      return collection ? publicCollection(collection) : null;
    },

    async listGuides(ownerId) {
      return sortedGuides(ownerId).map((guide) => {
        const visible = publicGuide(guide, ownerId);
        return {
          ...visible,
          // Drafts show their owner a badge instead of pretending to be live.
          status: guide.status,
        };
      });
    },

    async searchGuides(ownerId, query) {
      const needle = query.trim().toLowerCase();
      const matches = sortedGuides(ownerId).filter((guide) => {
        if (!needle) return true;
        return [
          guide.title,
          guide.summary,
          guide.destination.city,
          guide.destination.country ?? "",
          ...guide.places.map((place) => place.name),
        ]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      });
      return matches.map((guide) => publicGuide(guide, ownerId));
    },

    async getGuideBySlug(ownerId, slug) {
      const guide = [...guides.values()].find((entry) => entry.slug === slug);
      if (!guide || !readableGuide(guide, ownerId)) return null;
      return publicGuide(guide, ownerId);
    },

    async getGuideById(ownerId, id) {
      const guide = ownedGuide(ownerId, id);
      return publicGuide(guide, ownerId);
    },

    async createGuide(ownerId, input) {
      const stamp = now();
      const base = slugify(input.title);
      let slug = base;
      for (
        let suffix = 2;
        [...guides.values()].some((g) => g.slug === slug);
        suffix += 1
      ) {
        slug = `${base}-${suffix}`;
      }
      const guide = {
        id: `guide-${randomUUID()}`,
        ownerId,
        slug,
        title: input.title,
        destination: input.destination,
        summary: input.summary,
        body: input.body ?? "",
        places: (input.places ?? []).map((place, index) => ({
          ...place,
          id: place.id || `gp-${randomUUID()}`,
          note: place.note ?? "",
          position: index,
        })),
        status: "draft",
        seeded: false,
        publishedAt: null,
        createdAt: stamp,
        updatedAt: stamp,
      };
      guides.set(guide.id, guide);
      return publicGuide(guide, ownerId);
    },

    async updateGuide(ownerId, id, patch) {
      const guide = ownedGuide(ownerId, id);
      const titleChanged =
        patch.title !== undefined && patch.title !== guide.title;
      for (const key of ["title", "summary", "body", "destination"]) {
        if (patch[key] !== undefined) guide[key] = patch[key];
      }
      if (patch.places !== undefined) {
        guide.places = patch.places.map((place, index) => ({
          ...place,
          id: place.id || `gp-${randomUUID()}`,
          note: place.note ?? "",
          position: index,
        }));
      }
      if (guide.status === "draft" && titleChanged) {
        const base = slugify(patch.title);
        if (![...guides.values()].some((g) => g.slug === base && g.id !== id)) {
          guide.slug = base;
        }
      }
      guide.updatedAt = now();
      return publicGuide(guide, ownerId);
    },

    async setGuideStatus(ownerId, id, status) {
      const guide = ownedGuide(ownerId, id);
      guide.status = status;
      guide.publishedAt =
        status === "published"
          ? (guide.publishedAt ?? now())
          : guide.publishedAt;
      guide.updatedAt = now();
      return publicGuide(guide, ownerId);
    },

    async saveGuidePlaces(ownerId, guideId) {
      const guide =
        guides.get(guideId) && readableGuide(guides.get(guideId), ownerId)
          ? guides.get(guideId)
          : null;
      if (!guide) throw notFound();
      const placeIds = [];
      for (const place of guide.places) {
        await this.savePlace(ownerId, {
          placeId: place.id,
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          type: "attraction",
          note: place.note || `From the guide “${guide.title}”.`,
        });
        placeIds.push(place.id);
      }
      return { saved: placeIds.length, placeIds };
    },

    // Used by the data screen: forget everything this visitor wrote.
    async deleteLibraryForOwner(ownerId) {
      for (const [id, place] of saved) {
        if (place.ownerId === ownerId) saved.delete(id);
      }
      for (const [id, collection] of collections) {
        if (collection.ownerId === ownerId) collections.delete(id);
      }
      for (const [id, guide] of guides) {
        if (guide.ownerId === ownerId) guides.delete(id);
      }
      return true;
    },

    async close() {},
  };
}

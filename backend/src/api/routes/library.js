// Library routes: saved places, collections, and public or drafted guides.
import {
  collectionInputSchema,
  collectionItemInputSchema,
  collectionPatchSchema,
  collectionReorderSchema,
  collectionSchema,
  guidePatchSchema,
  guidePublishSchema,
  guideInputSchema,
  guideSaveResultSchema,
  guideSchema,
  savedPlaceInputSchema,
  savedPlaceSchema,
} from "@trippilot/shared/schemas";

const invalid = (issues) => ({
  code: "INVALID_REQUEST",
  userMessage: "Some fields need another look.",
  issues: issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  })),
});

const savedDto = (record) =>
  savedPlaceSchema.parse({
    id: record.placeId,
    name: record.name,
    lat: record.lat,
    lng: record.lng,
    type: record.type,
    savedAt: record.savedAt,
    ...(record.note ? { note: record.note } : {}),
    ...(record.image ? { image: record.image } : {}),
    ...(record.sourceUrl ? { sourceUrl: record.sourceUrl } : {}),
  });

const collectionDto = (collection) => collectionSchema.parse(collection);
const guideDto = (guide) => guideSchema.parse(guide);

export function registerLibraryRoutes(app, { repository }) {
  const owner = (request) => request.ownerId;

  const body = (schema, request, reply) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      reply.code(400).send(invalid(parsed.error.issues));
      return null;
    }
    return parsed.data;
  };

  app.get("/api/saved", async (request) => {
    const places = await repository.listSavedPlaces(owner(request));
    return places.map(savedDto);
  });

  app.post("/api/saved", async (request, reply) => {
    const input = body(savedPlaceInputSchema, request, reply);
    if (!input) return reply;
    const record = await repository.savePlace(owner(request), {
      placeId: input.id,
      name: input.name,
      lat: input.lat,
      lng: input.lng,
      type: input.type,
      note: input.note,
      image: input.image,
      sourceUrl: input.sourceUrl,
      savedAt: input.savedAt,
    });
    return reply.code(201).send(savedDto(record));
  });

  app.delete("/api/saved/:placeId", async (request) => {
    await repository.removeSavedPlace(owner(request), request.params.placeId);
    return { removed: true };
  });

  app.get("/api/collections", async (request) => {
    const collections = await repository.listCollections(owner(request));
    return collections.map(collectionDto);
  });

  app.post("/api/collections", async (request, reply) => {
    const input = body(collectionInputSchema, request, reply);
    if (!input) return reply;
    const collection = await repository.createCollection(owner(request), input);
    return reply.code(201).send(collectionDto(collection));
  });

  app.patch("/api/collections/:id", async (request, reply) => {
    const input = body(collectionPatchSchema, request, reply);
    if (!input) return reply;
    const collection = await repository.updateCollection(
      owner(request),
      request.params.id,
      input,
    );
    return collectionDto(collection);
  });

  app.delete("/api/collections/:id", async (request) => {
    await repository.deleteCollection(owner(request), request.params.id);
    return { removed: true };
  });

  app.post("/api/collections/:id/items", async (request, reply) => {
    const input = body(collectionItemInputSchema, request, reply);
    if (!input) return reply;
    const collection = await repository.addCollectionItem(
      owner(request),
      request.params.id,
      input,
    );
    return reply.code(201).send(collectionDto(collection));
  });

  app.delete("/api/collections/:id/items/:itemId", async (request) => {
    const collection = await repository.removeCollectionItem(
      owner(request),
      request.params.id,
      request.params.itemId,
    );
    return collectionDto(collection);
  });

  app.post("/api/collections/:id/reorder", async (request, reply) => {
    const input = body(collectionReorderSchema, request, reply);
    if (!input) return reply;
    const collection = await repository.reorderCollection(
      owner(request),
      request.params.id,
      input.itemIds,
    );
    return collectionDto(collection);
  });

  app.post("/api/collections/:id/share", async (request) => {
    const { token } = await repository.shareCollection(
      owner(request),
      request.params.id,
    );
    return { token };
  });

  // Public: anyone holding the token can read the collection.
  app.get("/api/collections/shared/:token", async (request, reply) => {
    const collection = await repository.getCollectionByToken(
      request.params.token,
    );
    if (!collection) {
      return reply.code(404).send({
        code: "NOT_FOUND",
        userMessage: "That shared collection does not exist.",
      });
    }
    return collectionDto(collection);
  });

  app.get("/api/guides", async (request) => {
    const guides = await repository.listGuides(owner(request));
    return guides.map(guideDto);
  });

  app.get("/api/guides/search", async (request) => {
    const guides = await repository.searchGuides(
      owner(request),
      String(request.query?.q ?? ""),
    );
    return guides.map(guideDto);
  });

  app.get("/api/guides/:slug", async (request, reply) => {
    const guide = await repository.getGuideBySlug(
      owner(request),
      request.params.slug,
    );
    if (!guide) {
      return reply.code(404).send({
        code: "NOT_FOUND",
        userMessage: "That guide is not published.",
      });
    }
    return guideDto(guide);
  });

  app.post("/api/guides", async (request, reply) => {
    const input = body(guideInputSchema, request, reply);
    if (!input) return reply;
    const guide = await repository.createGuide(owner(request), input);
    return reply.code(201).send(guideDto(guide));
  });

  app.patch("/api/guides/:id", async (request, reply) => {
    const input = body(guidePatchSchema, request, reply);
    if (!input) return reply;
    const guide = await repository.updateGuide(
      owner(request),
      request.params.id,
      input,
    );
    return guideDto(guide);
  });

  app.post("/api/guides/:id/publish", async (request, reply) => {
    const input = body(guidePublishSchema, request, reply);
    if (!input) return reply;
    const guide = await repository.setGuideStatus(
      owner(request),
      request.params.id,
      input.published ? "published" : "draft",
    );
    return guideDto(guide);
  });

  app.post("/api/guides/:id/save", async (request) => {
    const result = await repository.saveGuidePlaces(
      owner(request),
      request.params.id,
    );
    return guideSaveResultSchema.parse(result);
  });
}

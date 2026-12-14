// Trip uploads: a whitelist, a 5 MB cap, owner and editor checks.
import { randomUUID } from "node:crypto";
import { basename } from "node:path";
import {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_BYTES,
  tripMediaDtoSchema,
} from "@trippilot/shared/schemas";
import { requireTripAccess } from "../access.js";
import { sniffType } from "../../media/files.js";

const extensionFor = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};

const tooLarge = {
  code: "FILE_TOO_LARGE",
  userMessage: "Files must be 5 MB or smaller.",
};
const wrongType = {
  code: "UNSUPPORTED_MEDIA_TYPE",
  userMessage: "Use a JPG, PNG, WEBP, GIF or PDF file.",
};

const safeName = (name) =>
  basename(String(name ?? "upload"))
    .replaceAll(/[^\w.\- ]+/g, "")
    .slice(0, 120) || "upload";

export function registerMediaRoutes(app, { repository, files }) {
  const owner = (request) => request.ownerId;
  const dto = (item) =>
    tripMediaDtoSchema.parse({
      id: item.id,
      tripId: item.tripId,
      name: item.name,
      type: item.type,
      size: item.size,
      createdAt: item.createdAt,
      filePath: `/api/media/${item.id}/file`,
    });

  app.get("/api/trips/:tripId/media", async (request) => {
    await requireTripAccess(repository, request.params.tripId, owner(request));
    const items = await repository.listTripMedia(request.params.tripId);
    return items.map(dto);
  });

  app.post("/api/trips/:tripId/media", async (request, reply) => {
    const { run } = await requireTripAccess(
      repository,
      request.params.tripId,
      owner(request),
      { write: true },
    );
    if (!request.isMultipart()) {
      return reply.code(415).send(wrongType);
    }
    let file;
    try {
      file = await request.file();
    } catch (error) {
      if (error.code === "FST_REQ_FILE_TOO_LARGE") {
        return reply.code(413).send(tooLarge);
      }
      throw error;
    }
    if (!file) {
      return reply.code(400).send({
        code: "INVALID_REQUEST",
        userMessage: "Choose a file to upload.",
      });
    }
    if (!ALLOWED_MEDIA_TYPES.includes(file.mimetype)) {
      file.file.resume();
      return reply.code(415).send(wrongType);
    }

    let buffer;
    try {
      buffer = await file.toBuffer();
    } catch (error) {
      if (error.code === "FST_REQ_FILE_TOO_LARGE") {
        return reply.code(413).send(tooLarge);
      }
      throw error;
    }
    if (file.file.truncated || buffer.length > MAX_MEDIA_BYTES) {
      return reply.code(413).send(tooLarge);
    }
    if (sniffType(buffer) !== file.mimetype) {
      return reply.code(415).send({
        code: "UNSUPPORTED_MEDIA_TYPE",
        userMessage: "That file's contents do not match its type.",
      });
    }

    const id = `media-${randomUUID()}`;
    const storagePath = `${run.ownerId ?? owner(request)}/${id}.${extensionFor[file.mimetype]}`;
    await files.save(storagePath, buffer);
    const item = await repository.createMedia({
      id,
      ownerId: run.ownerId ?? owner(request),
      tripId: run.id,
      name: safeName(file.filename),
      type: file.mimetype,
      size: buffer.length,
      path: storagePath,
    });
    return reply.code(201).send(dto(item));
  });

  app.get("/api/media/:id/file", async (request, reply) => {
    const item = await repository.getMedia(request.params.id);
    await requireTripAccess(repository, item.tripId, owner(request));
    const buffer = await files.read(item.path);
    return reply
      .header("content-type", item.type)
      .header("cache-control", "private, max-age=60")
      .send(buffer);
  });

  app.delete("/api/media/:id", async (request) => {
    const item = await repository.getMedia(request.params.id);
    await requireTripAccess(repository, item.tripId, owner(request), {
      write: true,
    });
    await repository.deleteMedia(item.id);
    await files.remove(item.path);
    return { removed: true };
  });
}

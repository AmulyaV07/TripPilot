// Trip uploads: the allowed types, the size cap and the public shape.
import { z } from "zod";

export const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
];
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;

export const mediaTypeSchema = z.enum(ALLOWED_MEDIA_TYPES);

export const tripMediaDtoSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  name: z.string().min(1).max(255),
  type: mediaTypeSchema,
  size: z.number().int().positive().max(MAX_MEDIA_BYTES),
  createdAt: z.iso.datetime({ offset: true }),
  // The API path that streams the file to someone allowed to see it.
  filePath: z.string().min(1),
});

/** @typedef {import("zod").infer<typeof tripMediaDtoSchema>} TripMedia */

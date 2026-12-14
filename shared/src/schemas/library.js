// Saved places, collections and guides: input contracts and public shapes.
import { z } from "zod";
import { placeEntitySchema, placeTypeSchema } from "./trip.js";

const citySchema = z.object({
  city: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(100).optional(),
});

// Text that came from a person: caps length, strips tags and control bytes.
// Rendering stays plain text; this is the second gate, not the only one.
const keepChar = (char) =>
  char.charCodeAt(0) >= 32 || char === "\n" || char === "\t";
const clean = (value) =>
  value
    .replaceAll(/<[^>]*>/g, "")
    .split("")
    .filter(keepChar)
    .join("")
    .trim();
const personText = (max) =>
  z
    .string()
    .max(max)
    .transform((value) => clean(value).replaceAll(/\s+/g, " "));
// Long-form text keeps its paragraph breaks.
const bodyText = (max) =>
  z
    .string()
    .max(max)
    .transform((value) =>
      clean(value)
        .replaceAll(/\r\n/g, "\n")
        .replaceAll(/\n{3,}/g, "\n\n"),
    );

export const collectionItemSchema = z.object({
  id: z.string().min(1),
  placeId: z.string().min(1),
  position: z.number().int().nonnegative(),
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  type: placeTypeSchema,
  note: z.string().max(300).optional(),
});

export const collectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  // Kept for the older callers that only read ids.
  placeIds: z.array(z.string().min(1)),
  items: z.array(collectionItemSchema).default([]),
  shareToken: z.string().min(8).nullable().default(null),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const collectionInputSchema = z.object({
  name: personText(80).pipe(z.string().min(1, "Name the collection")),
  description: personText(400).default(""),
});

export const collectionItemInputSchema = z.object({
  placeId: z.string().min(1),
  name: personText(120).pipe(z.string().min(1)),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  type: placeTypeSchema,
  note: personText(300).optional(),
});

export const collectionReorderSchema = z.object({
  itemIds: z.array(z.string().min(1)).min(1).max(200),
});

export const collectionPatchSchema = z
  .object({
    name: personText(80).pipe(z.string().min(1)).optional(),
    description: personText(400).optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, {
    message: "Send a name or description to change.",
  });

export const guidePlaceSchema = z.object({
  id: z.string().min(1),
  name: personText(120).pipe(z.string().min(1)),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  note: personText(300).default(""),
});

export const guideStatusSchema = z.enum(["draft", "published"]);

export const guideSchema = z.object({
  id: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Slugs use lowercase letters, numbers and dashes"),
  title: z.string().min(1),
  destination: citySchema,
  summary: z.string().min(1),
  image: z.url().optional(),
  // Added in E5; defaults keep the older read-only callers valid.
  body: z.string().default(""),
  places: z.array(guidePlaceSchema).default([]),
  status: guideStatusSchema.default("published"),
  // True only for the visitor who wrote it.
  editable: z.boolean().default(false),
  publishedAt: z.iso.datetime({ offset: true }).nullable().default(null),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
});

export const guideInputSchema = z.object({
  title: personText(120).pipe(z.string().min(1, "Give the guide a title")),
  destination: citySchema,
  summary: personText(400).pipe(z.string().min(1, "Write a short summary")),
  body: bodyText(20000),
  places: z.array(guidePlaceSchema).max(30).default([]),
});

export const guidePatchSchema = z
  .object({
    title: personText(120).pipe(z.string().min(1)).optional(),
    destination: citySchema.optional(),
    summary: personText(400).pipe(z.string().min(1)).optional(),
    body: bodyText(20000).optional(),
    places: z.array(guidePlaceSchema).max(30).optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, {
    message: "Send at least one field to change.",
  });

export const guidePublishSchema = z.object({
  published: z.boolean(),
});

export const guideSearchSchema = z.object({
  q: z.string().trim().max(200).default(""),
});

export const guideSaveResultSchema = z.object({
  saved: z.number().int().nonnegative(),
  placeIds: z.array(z.string().min(1)),
});

export const savedPlaceInputSchema = placeEntitySchema.extend({
  note: z.string().max(300).optional(),
  savedAt: z.iso.datetime({ offset: true }).optional(),
});

/** @typedef {import("zod").infer<typeof collectionSchema>} Collection */
/** @typedef {import("zod").infer<typeof guideSchema>} Guide */

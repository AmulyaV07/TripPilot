// Validates trip uploads and stores mock file metadata with local previews.
import { tripMediaSchema } from "@trippilot/shared/schemas";
import { z } from "zod";

const STORE_KEY = "trippilot.mock-media.v1";
const maxBytes = 5 * 1024 * 1024;
const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
];
const fileInputSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(allowedTypes),
  size: z.number().int().positive().max(maxBytes),
});
const metadataArraySchema = tripMediaSchema.array();
const previewMap = new Map();

export class MediaValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "MediaValidationError";
  }
}

export function validateTripMediaFile(file) {
  if (!file || typeof file !== "object")
    return { success: false, message: "Choose an image or PDF file." };
  if (Number(file.size) > maxBytes)
    return { success: false, message: "File must be 5 MB or smaller." };
  if (!allowedTypes.includes(file.type))
    return {
      success: false,
      message: "Use a JPG, PNG, WEBP, GIF, or PDF file.",
    };
  const parsed = fileInputSchema.safeParse({
    name: file.name,
    type: file.type,
    size: file.size,
  });
  return parsed.success
    ? { success: true, data: parsed.data }
    : { success: false, message: "This file could not be validated." };
}

function readItems() {
  if (typeof window === "undefined") return [];
  try {
    return metadataArraySchema.parse(
      JSON.parse(window.localStorage.getItem(STORE_KEY) ?? "[]"),
    );
  } catch {
    window.localStorage.removeItem(STORE_KEY);
    return [];
  }
}

function saveItems(items) {
  const parsed = metadataArraySchema.parse(items);
  if (typeof window !== "undefined")
    window.localStorage.setItem(STORE_KEY, JSON.stringify(parsed));
  return parsed;
}

export class MockTripMediaStore {
  async list(tripId) {
    return readItems()
      .filter((item) => item.tripId === tripId)
      .map((item) => ({ ...item, previewUrl: previewMap.get(item.id) }));
  }
  async add(tripId, file) {
    const validated = validateTripMediaFile(file);
    if (!validated.success) throw new MediaValidationError(validated.message);
    const item = tripMediaSchema.parse({
      id: globalThis.crypto?.randomUUID?.() ?? `media-${Date.now()}`,
      tripId,
      ...validated.data,
      addedAt: new Date().toISOString(),
    });
    let url;
    try {
      if (typeof URL.createObjectURL === "function")
        url = URL.createObjectURL(file);
    } catch {
      url = undefined;
    }
    if (url) previewMap.set(item.id, url);
    saveItems([item, ...readItems()]);
    return { ...item, previewUrl: url };
  }
  async remove(id) {
    const url = previewMap.get(id);
    if (url) URL.revokeObjectURL?.(url);
    previewMap.delete(id);
    saveItems(readItems().filter((item) => item.id !== id));
  }
}

export const mockTripMediaStore = new MockTripMediaStore();

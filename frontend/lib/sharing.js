// Shared helpers for trip sharing and receipt uploads.
const allowedReceiptTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);
const maxReceiptBytes = 5 * 1024 * 1024;

export function validateReceiptFile(file) {
  if (!file) return { ok: false, error: "Choose a file to upload." };
  if (!allowedReceiptTypes.has(file.type))
    return { ok: false, error: "That file type is not supported." };
  if (file.size > maxReceiptBytes)
    return { ok: false, error: "File must be 5 MB or smaller." };
  return { ok: true, error: "" };
}

export function isValidShareToken(token) {
  return typeof token === "string" && token.trim().length >= 8;
}

export const receiptLimits = { allowedReceiptTypes, maxReceiptBytes };

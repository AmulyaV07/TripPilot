// Receipt extraction: a reviewed reading, never a saved booking on its own.
import {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_BYTES,
  receiptExtractionSchema,
} from "@trippilot/shared/schemas";
import { sniffType } from "../../media/files.js";

const tooLarge = {
  code: "FILE_TOO_LARGE",
  userMessage: "Receipts must be 5 MB or smaller.",
};
const wrongType = {
  code: "UNSUPPORTED_MEDIA_TYPE",
  userMessage: "Use a JPG, PNG, WEBP, GIF or PDF receipt.",
};
const unreadable = {
  code: "RECEIPT_UNREADABLE",
  userMessage:
    "We could not read that receipt. Try a clearer photo, or add the booking by hand.",
};

const filled = (receipt) =>
  Boolean(
    receipt.provider &&
    receipt.date &&
    typeof receipt.amount === "number" &&
    receipt.currency,
  );

export function registerReceiptRoutes(app, { vision }) {
  app.post("/api/receipts/extract", async (request, reply) => {
    if (!request.isMultipart()) return reply.code(415).send(wrongType);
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
        userMessage: "Choose a receipt to read.",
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
      return reply.code(415).send(wrongType);
    }

    try {
      const extracted = receiptExtractionSchema.parse(
        await vision.extract({ buffer, mimetype: file.mimetype }),
      );
      // The file is not written to disk and nothing is logged but this event.
      return {
        ...extracted,
        complete: filled(extracted),
        ...(vision.mode === "mock" ? { sample: true } : {}),
      };
    } catch {
      return reply.code(422).send(unreadable);
    }
  });
}

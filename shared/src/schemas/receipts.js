// Receipt extraction: only what a document shows, never invented values.
import { z } from "zod";

const nullableText = (max) => z.string().max(max).nullable().default(null);

export const receiptExtractionSchema = z.object({
  provider: nullableText(120),
  date: z.iso.date().nullable().default(null),
  amount: z.number().nonnegative().max(10_000_000).nullable().default(null),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]).nullable().default(null),
  confirmationCode: nullableText(60),
  // True when a person can confirm it without hunting for missing fields.
  complete: z.boolean().default(false),
});

/** @typedef {import("zod").infer<typeof receiptExtractionSchema>} ReceiptExtraction */

// Booking contracts: what can be written, and the lifecycle statuses.
import { z } from "zod";

export const bookingTypeSchema = z.enum(["transport", "stay", "activity"]);
export const bookingStatusSchema = z.enum([
  "idea",
  "planned",
  "booked",
  "cancelled",
]);

const clean = (value) =>
  value
    .replaceAll(/<[^>]*>/g, "")
    .split("")
    .filter((character) => character.charCodeAt(0) >= 32)
    .join("")
    .replaceAll(/\s+/g, " ")
    .trim();

export const bookingInputSchema = z.object({
  type: bookingTypeSchema,
  title: z
    .string()
    .max(120)
    .transform(clean)
    .pipe(z.string().min(1, "Name the booking")),
  date: z.iso.date(),
  cost: z.number().nonnegative().max(10_000_000),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]).default("INR"),
  status: bookingStatusSchema.default("planned"),
  confirmationCode: z.string().max(60).transform(clean).optional(),
  source: z.enum(["manual", "receipt"]).default("manual"),
});

export const bookingPatchSchema = bookingInputSchema.partial();

/** @typedef {import("zod").infer<typeof bookingInputSchema>} BookingInput */

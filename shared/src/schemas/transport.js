// Transport mode, option and ranking contracts shared by API, agents and UI.
import { z } from "zod";

const citySchema = z.object({
  city: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(100).optional(),
});

export const transportModeSchema = z.enum([
  "flight",
  "train",
  "bus",
  "cab",
  "self-drive",
  "ferry",
  "rail-cab",
]);

export const transportComfortSchema = z.enum([
  "basic",
  "standard",
  "comfortable",
]);

export const transportOptionSchema = z.object({
  id: z.string().min(1),
  mode: transportModeSchema,
  name: z.string().min(1),
  origin: citySchema,
  destination: citySchema,
  departureAt: z.iso.datetime({ offset: true }),
  arrivalAt: z.iso.datetime({ offset: true }),
  durationMinutes: z.number().int().positive(),
  pricePerTraveler: z.number().nonnegative(),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  comfort: transportComfortSchema,
  // True for every price built from a table or fixture, never a live quote.
  priceIsEstimate: z.boolean().default(true),
  // No timetable is claimed: the departure is a typical window.
  departureIsEstimate: z.boolean().default(true),
  distanceKm: z.number().nonnegative().optional(),
  source: z.string().min(1),
});

export const transportPickLabelSchema = z.enum([
  "cheapest",
  "fastest",
  "most-comfortable",
  "best-value",
]);

export const transportPickSchema = z.object({
  optionId: z.string().min(1),
  label: transportPickLabelSchema,
});

export const transportPicksSchema = z.array(transportPickSchema).max(4);

/** @typedef {import("zod").infer<typeof transportOptionSchema>} TransportOption */
/** @typedef {import("zod").infer<typeof transportPickSchema>} TransportPick */
/** @typedef {import("zod").infer<typeof transportModeSchema>} TransportMode */

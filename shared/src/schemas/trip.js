// Defines shared trip validation contracts.
import { z } from "zod";
import { transportModeSchema } from "./transport.js";
export const tripCitySchema = z.object({
  city: z.string().trim().min(2, "Enter a city name").max(300),
  country: z.string().trim().min(2).max(100).optional(),
});
export const storedTripRequestSchema = z
  .object({
    origin: tripCitySchema,
    destination: tripCitySchema,
    departureDate: z.iso.date(),
    returnDate: z.iso.date(),
    travelers: z.number().int().min(1).max(12),
    budget: z.number().positive().finite(),
    currency: z.enum(["INR", "USD", "EUR", "GBP"]).default("INR"),
    // Empty means "show me everything"; otherwise the budget stage picks here.
    preferredModes: z.array(transportModeSchema).max(7).default([]),
    interests: z.string().trim().max(200).optional(),
    dietary: z.string().trim().max(100).optional(),
    travelStyle: z.string().trim().max(100).optional(),
  })
  .superRefine((request, context) => {
    if (
      request.origin.city.toLocaleLowerCase() ===
        request.destination.city.toLocaleLowerCase() &&
      (request.origin.country ?? "").toLowerCase() ===
        (request.destination.country ?? "").toLowerCase()
    ) {
      context.addIssue({
        code: "custom",
        path: ["destination", "city"],
        message: "Destination must differ from origin",
      });
      /** @typedef {import("zod").infer<typeof tripRequestSchema>} TripRequest */
    }
    const departureIsValid = z.iso
      .date()
      .safeParse(request.departureDate).success;
    const returnIsValid = z.iso.date().safeParse(request.returnDate).success;
    if (
      departureIsValid &&
      returnIsValid &&
      request.returnDate < request.departureDate
    ) {
      context.addIssue({
        code: "custom",
        path: ["returnDate"],
        message: "Return date must be on or after departure date",
      });
    }
  });
export const tripRequestSchema = storedTripRequestSchema.superRefine(
  (request, context) => {
    const today = new Date().toISOString().slice(0, 10);
    if (
      z.iso.date().safeParse(request.departureDate).success &&
      request.departureDate < today
    ) {
      context.addIssue({
        code: "custom",
        path: ["departureDate"],
        message: "Departure date cannot be in the past",
      });
    }
  },
);
export const placeTypeSchema = z.enum([
  "transport",
  "stay",
  "attraction",
  "restaurant",
  "event",
]);
export const placeEntitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  type: placeTypeSchema,
  image: z.url().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  source: z.string().optional(),
  sourceUrl: z.url({ protocol: /^https$/ }).optional(),
  fetchedAt: z.iso.datetime({ offset: true }).optional(),
  confidence: z.enum(["high", "medium", "low"]).optional(),
  checks: z.array(z.string()).optional(),
});
/** @typedef {import("zod").infer<typeof placeEntitySchema>} PlaceEntity */
export const itineraryItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  startTime: z.iso.datetime({ offset: true }).optional(),
  endTime: z.iso.datetime({ offset: true }).optional(),
  entityIds: z.array(z.string().min(1)),
  estimatedCost: z.number().nonnegative(),
  costUnestimated: z.boolean().optional(),
  costIncluded: z.boolean().optional(),
});
export const itineraryDaySchema = z.object({
  date: z.iso.date(),
  items: z.array(itineraryItemSchema),
});
export const itinerarySchema = z.object({
  days: z.array(itineraryDaySchema).min(1),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  estimatedTotal: z.number().nonnegative(),
});

// Defines shared tool input and output contracts.
import { z } from "zod";
import { placeEntitySchema, tripCitySchema } from "./trip.js";
import { transportOptionSchema } from "./ui.js";

const currencySchema = z.enum(["INR", "USD", "EUR", "GBP"]);
const latitudeSchema = z.number().min(-90).max(90);
const longitudeSchema = z.number().min(-180).max(180);

export const cityQuerySchema = tripCitySchema;

export const coordinatesSchema = z.object({
  lat: latitudeSchema,
  lng: longitudeSchema,
});

export const geocodeMatchSchema = z.object({
  name: z.string().min(1),
  lat: latitudeSchema,
  lng: longitudeSchema,
  displayName: z.string().min(1),
  country: z.string().min(1).optional(),
  source: z.string().min(1),
});
export const geocodeOutputSchema = z.object({
  matches: z.array(geocodeMatchSchema),
});

export const weatherInputSchema = z.object({
  lat: latitudeSchema,
  lng: longitudeSchema,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
});
export const weatherDaySchema = z.object({
  date: z.iso.date(),
  minC: z.number(),
  maxC: z.number(),
  summary: z.string().min(1),
  precipitationMm: z.number().nonnegative(),
});
export const weatherOutputSchema = z.object({
  days: z.array(weatherDaySchema),
  forecastWindow: z.object({ from: z.iso.date(), to: z.iso.date() }).optional(),
  source: z.string().min(1),
});

export const attractionsInputSchema = z.object({
  lat: latitudeSchema,
  lng: longitudeSchema,
  radiusMeters: z.number().int().positive().max(50000).default(15000),
  destination: cityQuerySchema.optional(),
});
export const attractionsOutputSchema = z.object({
  places: z.array(placeEntitySchema),
  source: z.string().min(1),
  guide: z.record(z.string(), z.unknown()).optional(),
});

export const routeInputSchema = z.object({
  from: coordinatesSchema,
  to: coordinatesSchema,
});
export const routeOutputSchema = z.object({
  distanceKm: z.number().nonnegative(),
  durationMinutes: z.number().int().nonnegative(),
  estimated: z.boolean(),
  source: z.string().min(1),
});

export const flightsInputSchema = z.object({
  origin: cityQuerySchema,
  destination: cityQuerySchema,
  date: z.iso.date(),
  travelers: z.number().int().min(1).max(12),
});
export const flightsOutputSchema = z.object({
  options: z.array(transportOptionSchema),
  indicative: z.literal(true),
  source: z.string().min(1),
});

export const staysInputSchema = z.object({
  city: cityQuerySchema,
  coordinates: coordinatesSchema.optional(),
  includeMapped: z.boolean().optional(),
  checkIn: z.iso.date(),
  checkOut: z.iso.date(),
  travelers: z.number().int().min(1).max(12),
});
export const stayOptionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  area: z.string().min(1),
  lat: latitudeSchema,
  lng: longitudeSchema,
  perNightEstimate: z.number().nonnegative(),
  currency: currencySchema,
  estimated: z.literal(true),
  approximate: z.boolean().optional(),
  url: z.url().optional(),
  source: z.string().min(1),
});
export const staysOutputSchema = z.object({
  stays: z.array(stayOptionSchema),
  nights: z.number().int().positive(),
  mappedStays: z.array(placeEntitySchema).optional(),
});

/** @typedef {import("zod").infer<typeof geocodeOutputSchema>} GeocodeOutput */
/** @typedef {import("zod").infer<typeof weatherOutputSchema>} WeatherOutput */
/** @typedef {import("zod").infer<typeof attractionsOutputSchema>} AttractionsOutput */
/** @typedef {import("zod").infer<typeof routeOutputSchema>} RouteOutput */
/** @typedef {import("zod").infer<typeof flightsOutputSchema>} FlightsOutput */
/** @typedef {import("zod").infer<typeof staysOutputSchema>} StaysOutput */

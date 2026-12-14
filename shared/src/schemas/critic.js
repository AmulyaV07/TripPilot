// Defines the critic contracts: what it checks and what it reports.
import { z } from "zod";
import { transportAgentOutputSchema } from "./agents.js";
import { costBreakdownSchema } from "./budget.js";
import {
  attractionsOutputSchema,
  staysOutputSchema,
  weatherOutputSchema,
} from "./tools.js";
import { itinerarySchema, tripRequestSchema } from "./trip.js";

export const violationCodeSchema = z.enum([
  "UNKNOWN_ENTITY",
  "TIME_OVERLAP",
  "DUPLICATE",
  "DATE_RANGE",
  "BUDGET",
  "COVERAGE",
  "WEATHER_CONFLICT",
  "MODE_NOT_FEASIBLE",
]);

export const violationSchema = z.object({
  code: violationCodeSchema,
  message: z.string().min(1),
  date: z.iso.date().optional(),
  itemId: z.string().min(1).optional(),
});

export const criticInputSchema = z.object({
  request: tripRequestSchema,
  breakdown: costBreakdownSchema,
  transport: transportAgentOutputSchema.nullable(),
  stay: staysOutputSchema.nullable(),
  attractions: attractionsOutputSchema.nullable(),
  weather: weatherOutputSchema.nullable(),
  itinerary: itinerarySchema,
});

export const criticOutputSchema = z.object({
  passed: z.boolean(),
  violations: z.array(violationSchema),
  warnings: z.array(violationSchema),
});

/** @typedef {import("zod").infer<typeof violationSchema>} Violation */

// Defines shared specialist agent input and output contracts.
import { z } from "zod";
import {
  attractionsOutputSchema,
  geocodeMatchSchema,
  routeOutputSchema,
  staysOutputSchema,
  weatherOutputSchema,
} from "./tools.js";
import { tripRequestSchema } from "./trip.js";
import { transportOptionSchema, transportPicksSchema } from "./transport.js";

export const agentNameSchema = z.enum([
  "transport",
  "stay",
  "weather",
  "attractions",
  "budget",
]);

export const planningInputSchema = z.object({
  request: tripRequestSchema,
  origin: geocodeMatchSchema,
  destination: geocodeMatchSchema,
});

export const destinationInputSchema = planningInputSchema.pick({
  destination: true,
});
const researchDatesSchema = z.object({
  departureDate: z.iso.date(),
  returnDate: z.iso.date(),
});
export const forecastAgentInputSchema = destinationInputSchema.extend({
  request: researchDatesSchema,
});
export const stayAgentInputSchema = destinationInputSchema.extend({
  includeMapped: z.boolean().optional(),
  request: researchDatesSchema.extend({
    travelers: z.number().int().min(1).max(12),
  }),
});

export const transportAgentOutputSchema = z.object({
  options: z.array(transportOptionSchema).max(8),
  // Up to four labelled picks: cheapest, fastest, most comfortable, best value.
  picks: transportPicksSchema,
  route: routeOutputSchema.nullable(),
  source: z.string().min(1),
});

export const stayAgentOutputSchema = staysOutputSchema;
export const weatherAgentOutputSchema = weatherOutputSchema;
export const attractionsAgentOutputSchema = attractionsOutputSchema;

/** @typedef {import("zod").infer<typeof planningInputSchema>} PlanningInput */
/** @typedef {import("zod").infer<typeof transportAgentOutputSchema>} TransportAgentOutput */
/** @typedef {import("./transport.js").TransportOption} TransportOption */
/** @typedef {import("./transport.js").TransportPick} TransportPick */

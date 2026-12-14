// Contracts for running a destination specialist without a trip plan.
import { z } from "zod";
import {
  attractionsOutputSchema,
  cityQuerySchema,
  geocodeMatchSchema,
  staysOutputSchema,
  weatherOutputSchema,
} from "./tools.js";

const placeKind = z.enum(["attractions", "food"]);
const dates = { startDate: z.iso.date(), endDate: z.iso.date() };
const destination = cityQuerySchema;

export const researchQuerySchema = z
  .discriminatedUnion("kind", [
    z.object({ kind: placeKind, destination }),
    z.object({ kind: z.literal("weather"), destination, ...dates }),
    z.object({
      kind: z.literal("stay"),
      destination,
      ...dates,
      travelers: z.number().int().min(1).max(12),
    }),
  ])
  .refine(
    (input) =>
      !("startDate" in input) ||
      (input.kind === "stay"
        ? input.endDate > input.startDate
        : input.endDate >= input.startDate),
    { path: ["endDate"], message: "Check that the dates are in order." },
  )
  .refine(
    (input) =>
      input.kind !== "weather" ||
      Date.parse(input.endDate) - Date.parse(input.startDate) <=
        31 * 86_400_000,
    {
      path: ["endDate"],
      message: "Use a weather date range of 32 days or fewer.",
    },
  );

const trace = {
  location: geocodeMatchSchema.pick({ displayName: true, source: true }),
  durationMs: z.number().nonnegative(),
};

export const researchResultSchema = z.discriminatedUnion("kind", [
  z.object({ ...trace, kind: placeKind, data: attractionsOutputSchema }),
  z.object({ ...trace, kind: z.literal("weather"), data: weatherOutputSchema }),
  z.object({ ...trace, kind: z.literal("stay"), data: staysOutputSchema }),
]);

export const researchKindSchema = z.enum([
  "attractions",
  "food",
  "weather",
  "stay",
]);
const assistantContextSchema = z.object({
  city: cityQuerySchema.shape.city.optional(),
  kind: researchKindSchema.optional(),
  choices: z.array(z.string()).max(10).optional(),
});
export const assistantQuerySchema = z.object({
  message: z.string().trim().min(1).max(600),
  context: assistantContextSchema.optional(),
});
export const assistantReplySchema = z.object({
  message: z.string(),
  context: assistantContextSchema,
  result: researchResultSchema.optional(),
  planCity: z.string().optional(),
});

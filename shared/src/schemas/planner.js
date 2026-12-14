// Defines the planner contracts: grounded input, trace, budget and output.
import { z } from "zod";
import { transportAgentOutputSchema } from "./agents.js";
import { costBreakdownSchema } from "./budget.js";
import {
  attractionsOutputSchema,
  staysOutputSchema,
  weatherOutputSchema,
} from "./tools.js";
import { itinerarySchema, tripRequestSchema } from "./trip.js";

export const plannerInputSchema = z.object({
  request: tripRequestSchema,
  breakdown: costBreakdownSchema,
  transport: transportAgentOutputSchema.nullable(),
  stay: staysOutputSchema.nullable(),
  weather: weatherOutputSchema.nullable(),
  attractions: attractionsOutputSchema.nullable(),
  preferences: z.string().trim().max(500).optional(),
  violations: z.array(z.string().min(1)).optional(),
});

export const runBudgetSchema = z.object({
  maxTokens: z.number().int().positive(),
  maxLlmCalls: z.number().int().positive(),
  tokensUsed: z.number().int().nonnegative(),
  llmCalls: z.number().int().nonnegative(),
});

export const plannerTraceSchema = z.object({
  promptVersion: z.string().min(1),
  llmCalls: z.number().int().nonnegative(),
  tokensUsed: z.number().int().nonnegative(),
  repaired: z.boolean(),
  source: z.string().optional(),
  fallbackReason: z.string().optional(),
  modelInput: z.string().optional(),
  modelOutput: z.string().optional(),
  modelTiming: z
    .object({
      requestMs: z.number().int().nonnegative(),
      queueMs: z.number().int().nonnegative(),
      loadMs: z.number().int().nonnegative().optional(),
      prefillMs: z.number().int().nonnegative().optional(),
      decodeMs: z.number().int().nonnegative().optional(),
      inputTokens: z.number().int().nonnegative(),
      outputTokens: z.number().int().nonnegative(),
    })
    .optional(),
});

export const plannerAgentOutputSchema = z.object({
  itinerary: itinerarySchema,
  trace: plannerTraceSchema,
});

/** @typedef {import("zod").infer<typeof plannerInputSchema>} PlannerInput */

export const finalPlanSchema = z.object({
  itinerary: itinerarySchema,
  guide: z.record(z.string(), z.unknown()).optional(),
  breakdown: costBreakdownSchema,
  assumptions: costBreakdownSchema.shape.assumptions,
  warnings: z.array(
    z.object({ code: z.string(), message: z.string() }).passthrough(),
  ),
  repairs: z.array(z.object({ code: z.string(), message: z.string() })),
  status: z.enum(["complete", "partial"]),
  missing: z.array(z.string()),
  sources: z.object({
    research: z.string().min(1),
    weather: z.string().min(1),
    attractions: z.string().min(1),
    food: z.string().min(1).optional(),
    transport: z.string().min(1),
    accommodation: z.string().min(1),
    planner: z.string().min(1),
  }),
  plannerFallback: z.string().optional(),
});

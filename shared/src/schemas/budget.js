// Defines the shared budget contracts: input, cost breakdown, feedback, result.
import { z } from "zod";
import { transportAgentOutputSchema } from "./agents.js";
import { attractionsOutputSchema, staysOutputSchema } from "./tools.js";
import { tripRequestSchema } from "./trip.js";

const moneySchema = z.number().nonnegative();
const currencySchema = z.enum(["INR", "USD", "EUR", "GBP"]);

export const selectionModeSchema = z.enum([
  "best-value",
  "cheapest-stay",
  "budget-mode",
]);

export const costCategorySchema = z.enum([
  "transport",
  "stay",
  "food",
  "localTravel",
  "entryFees",
]);

export const budgetInputSchema = z.object({
  request: tripRequestSchema,
  transport: transportAgentOutputSchema.nullable(),
  stay: staysOutputSchema.nullable(),
  attractions: attractionsOutputSchema.nullable(),
  replanCount: z.number().int().min(0).max(2),
});

export const budgetAssumptionsSchema = z.object({
  foodPerDayPerTraveler: moneySchema,
  localTravelPerDay: moneySchema,
  entryFeePerAttraction: moneySchema,
  maxPaidAttractions: z.number().int().nonnegative(),
  bufferPercent: z.number().min(0).max(1),
});

export const costBreakdownSchema = z.object({
  currency: currencySchema,
  budget: moneySchema,
  travelers: z.number().int().positive(),
  nights: z.number().int().nonnegative(),
  days: z.number().int().positive(),
  mode: selectionModeSchema,
  selected: z.object({
    transportId: z.string().min(1).nullable(),
    transportMode: z.string().min(1).nullable().default(null),
    stayId: z.string().min(1).nullable(),
  }),
  // The destination's per-day local transport, from the city-tier table.
  localTransport: z.object({
    tier: z.string().min(1),
    mode: z.string().min(1),
    perDay: moneySchema,
  }),
  lines: z.object({
    transport: moneySchema,
    stay: moneySchema,
    food: moneySchema,
    localTravel: moneySchema,
    entryFees: moneySchema,
  }),
  subtotal: moneySchema,
  buffer: moneySchema,
  total: moneySchema,
  assumptions: budgetAssumptionsSchema,
});

export const budgetFeedbackSchema = z.object({
  code: z.literal("BUDGET_EXCEEDED"),
  overBy: z.number().positive(),
  largestCategory: costCategorySchema,
  suggestions: z.array(z.string().min(1)).min(1),
});

export const budgetAgentOutputSchema = z.object({
  status: z.enum(["ok", "over_budget"]),
  breakdown: costBreakdownSchema,
  feedback: budgetFeedbackSchema.nullable(),
});

/** @typedef {import("zod").infer<typeof costBreakdownSchema>} CostBreakdown */
/** @typedef {import("zod").infer<typeof budgetFeedbackSchema>} BudgetFeedback */
/** @typedef {import("zod").infer<typeof budgetAgentOutputSchema>} BudgetAgentOutput */

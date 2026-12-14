// Totals the selected trip and enforces the budget. Deterministic and offline.
import {
  budgetAgentOutputSchema,
  budgetInputSchema,
} from "@trippilot/shared/schemas";
import { defineAgent } from "./agent.js";
import { buildFeedback, computeBreakdown } from "./budget/costs.js";

export function createBudgetAgent() {
  return defineAgent({
    name: "budget",
    inputSchema: budgetInputSchema,
    outputSchema: budgetAgentOutputSchema,
    critical: true,
    handler(input) {
      const breakdown = computeBreakdown(input);
      if (breakdown.total <= breakdown.budget) {
        return { status: "ok", breakdown, feedback: null };
      }
      return {
        status: "over_budget",
        breakdown,
        feedback: buildFeedback({ breakdown, stay: input.stay }),
      };
    },
  });
}

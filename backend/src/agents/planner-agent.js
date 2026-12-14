// Plans the itinerary from approved tool data, with one repair attempt.
import {
  itinerarySchema,
  plannerAgentOutputSchema,
  plannerInputSchema,
} from "@trippilot/shared/schemas";
import { formatIssues } from "../lib/validation.js";
import { buildPlannerPrompt } from "./planner/prompt.js";

const MAX_ATTEMPTS = 2;

const stageError = (name, code, message) => ({
  name,
  code,
  message,
  retryable: false,
});

const failed = (error, runBudget) => ({
  status: "failed",
  data: null,
  errors: [error],
  runBudget,
});

function readItinerary(response) {
  const candidate =
    response.parsed ??
    (() => {
      try {
        return JSON.parse(response.text);
      } catch {
        return undefined;
      }
    })();
  if (candidate === undefined) {
    return { ok: false, errors: "input: response was not valid JSON" };
  }
  const parsed = itinerarySchema.safeParse(candidate);
  if (!parsed.success) {
    return { ok: false, errors: formatIssues(parsed.error) };
  }
  return { ok: true, value: parsed.data };
}

function overBudget(runBudget) {
  return runBudget.tokensUsed > runBudget.maxTokens;
}

function limitError(runBudget, reason) {
  return stageError(
    "GateFailure",
    "RUN_LIMIT",
    `Planner stopped: ${reason} (${runBudget.tokensUsed}/${runBudget.maxTokens} tokens, ${runBudget.llmCalls}/${runBudget.maxLlmCalls} calls)`,
  );
}

export function createPlannerAgent({ llm }) {
  return {
    name: "planner",
    async run(input, { runBudget }) {
      const parsedInput = plannerInputSchema.safeParse(input);
      if (!parsedInput.success) {
        return failed(
          stageError(
            "ValidationError",
            "INVALID_REQUEST",
            `planner: ${formatIssues(parsedInput.error)}`,
          ),
          runBudget,
        );
      }

      const { system, user, promptVersion } = buildPlannerPrompt(
        parsedInput.data,
      );
      const budget = { ...runBudget };
      let prompt = user;
      let lastErrors = "";

      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
        if (budget.llmCalls >= budget.maxLlmCalls) {
          return failed(limitError(budget, "call cap reached"), budget);
        }
        let response;
        try {
          response = await llm.complete({
            system,
            prompt,
            schema: itinerarySchema,
            maxTokens: budget.maxTokens,
          });
        } catch (error) {
          return failed(
            stageError(
              "UpstreamError",
              "UPSTREAM_FAILURE",
              error instanceof Error ? error.message : String(error),
            ),
            budget,
          );
        }
        budget.llmCalls += 1;
        budget.tokensUsed +=
          (response.usage?.inputTokens ?? 0) +
          (response.usage?.outputTokens ?? 0);
        if (overBudget(budget)) {
          return failed(limitError(budget, "token cap reached"), budget);
        }

        const result = readItinerary(response);
        if (result.ok) {
          return {
            status: "ok",
            data: plannerAgentOutputSchema.parse({
              itinerary: result.value,
              trace: {
                promptVersion,
                llmCalls: budget.llmCalls,
                tokensUsed: budget.tokensUsed,
                repaired: attempt > 0,
              },
            }),
            errors: [],
            runBudget: budget,
          };
        }
        lastErrors = result.errors;
        prompt = [
          user,
          "",
          "Your previous answer was rejected.",
          `Previous answer: ${response.text}`,
          `Validation errors: ${lastErrors}`,
          "Return corrected JSON that matches the itinerary schema.",
        ].join("\n");
      }

      return failed(
        stageError(
          "GateFailure",
          "PLANNER_INVALID_OUTPUT",
          `Planner output failed validation after one repair attempt: ${lastErrors}`,
        ),
        budget,
      );
    },
  };
}

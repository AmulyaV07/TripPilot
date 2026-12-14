// Assembles the gated planning graph and its run entry point.
import { END, START, StateGraph } from "@langchain/langgraph";
import { runEventSchema } from "@trippilot/shared/schemas";
import { MAX_REPLANS } from "../agents/budget/constants.js";
import { MAX_CRITIQUES } from "../agents/critic/constants.js";
import { createMockLlm } from "../llm/llm.js";
import { createNodes } from "./nodes.js";
import { PlanningState } from "./state.js";

export function createRecorder() {
  const counts = {};
  return {
    counts,
    record(name) {
      counts[name] = (counts[name] ?? 0) + 1;
    },
  };
}

const continueTo = (next) => (state) => (state.failure ? END : next);

// Within budget goes on to the planner; otherwise relax twice, then fail.
const afterBudget = (state) => {
  if (state.failure) return END;
  const budget = state.data.budget;
  if (!budget) return END;
  if (budget.status === "ok") return "planner";
  return state.replanCount < MAX_REPLANS
    ? "relax-selection"
    : "finalize-failure";
};

// A verified plan is finished; violations go back to the planner twice, then fail.
const afterCritic = (state) => {
  if (state.failure) return END;
  const critic = state.data.critic;
  if (!critic) return END;
  if (critic.passed) return "finalize-success";
  return state.critiqueCount < MAX_CRITIQUES
    ? "revise-plan"
    : "finalize-failure";
};

export const DEFAULT_RUN_BUDGET = Object.freeze({
  maxTokens: 8000,
  maxLlmCalls: 3,
});

const loopStages = new Set(["budget", "relax-selection", "finalize-failure"]);

// A no-op node so one gated edge can fan out to the parallel agent branches.
const fanOut = () => ({});

export function buildPlanningGraph({
  tools,
  recorder,
  clock = () => Date.now(),
  llm = createMockLlm(),
  ledger,
  skipCritic = false,
}) {
  const nodes = createNodes({ tools, recorder, clock, llm, ledger });
  const graph = new StateGraph(PlanningState)
    .addNode("validate-request", nodes.validateRequest)
    .addNode("resolve-places", nodes.resolvePlaces)
    .addNode("fan-out", fanOut)
    .addNode("transport", nodes.transport)
    .addNode("stay", nodes.stay)
    .addNode("weather", nodes.weather)
    .addNode("attractions", nodes.attractions)
    .addNode("food", nodes.food)
    .addNode("join-agents", nodes.joinAgents)
    .addNode("budget", nodes.budget)
    .addNode("relax-selection", nodes.relaxSelection)
    .addNode("finalize-failure", nodes.finalizeFailure)
    .addNode("planner", nodes.planner)
    .addNode("finalize-success", nodes.finalizeSuccess)
    .addEdge(START, "validate-request")
    .addConditionalEdges("validate-request", continueTo("resolve-places"), [
      "resolve-places",
      END,
    ])
    .addConditionalEdges("resolve-places", continueTo("fan-out"), [
      "fan-out",
      END,
    ])
    .addEdge("fan-out", "transport")
    .addEdge("fan-out", "stay")
    .addEdge("fan-out", "weather")
    .addEdge("fan-out", "attractions")
    .addEdge("fan-out", "food")
    .addEdge("transport", "join-agents")
    .addEdge("stay", "join-agents")
    .addEdge("weather", "join-agents")
    .addEdge("attractions", "join-agents")
    .addEdge("food", "join-agents")
    .addEdge("join-agents", "budget")
    .addConditionalEdges("budget", afterBudget, [
      "relax-selection",
      "finalize-failure",
      "planner",
      END,
    ])
    .addEdge("relax-selection", "budget")
    .addEdge("finalize-failure", END);

  if (skipCritic) {
    // Baseline path: planner straight to finalize, no critic nodes at all.
    graph.addConditionalEdges("planner", continueTo("finalize-success"), [
      "finalize-success",
      END,
    ]);
  } else {
    graph
      .addNode("critic", nodes.critic)
      .addNode("revise-plan", nodes.revisePlan)
      .addConditionalEdges("planner", continueTo("critic"), ["critic", END])
      .addConditionalEdges("critic", afterCritic, [
        "revise-plan",
        "finalize-success",
        "finalize-failure",
        END,
      ])
      .addEdge("revise-plan", "planner");
  }

  return graph.addEdge("finalize-success", END).compile();
}

export function finalEvents(state) {
  if (state.failure) {
    return [
      {
        type: "run.failed",
        runId: state.runId,
        reason: state.failure.name,
        message: state.failure.message,
      },
    ];
  }
  const totalCost =
    state.data.budget?.breakdown?.total ?? state.data.offers?.totalCost ?? 0;
  const budget = state.data.request?.budget ?? 0;
  const degraded = state.stages.some(
    (stage) =>
      stage.status === "degraded" &&
      stage.name !== "food" &&
      !loopStages.has(stage.name),
  );
  const partial = degraded || state.data.final?.status === "partial";
  return [
    {
      type: "run.completed",
      runId: state.runId,
      status: partial ? "partial" : "ok",
      totalCost,
      budgetUsed:
        budget > 0 ? Math.round((totalCost / budget) * 1000) / 1000 : 0,
    },
  ];
}

export async function runPlan({
  input,
  runId = `run-${Date.now()}`,
  tools,
  recorder = createRecorder(),
  clock = () => Date.now(),
  llm,
  preferences = null,
  runBudget = {},
  skipCritic = false,
}) {
  const graph = buildPlanningGraph({ tools, recorder, clock, llm, skipCritic });
  const started = {
    type: "run.started",
    runId,
    summary: `${input?.origin?.city ?? "Unknown origin"} to ${input?.destination?.city ?? "unknown destination"}`,
  };
  const state = await graph.invoke({
    input,
    runId,
    events: [started],
    preferences,
    runBudget: {
      maxTokens: runBudget.maxTokens ?? DEFAULT_RUN_BUDGET.maxTokens,
      maxLlmCalls: runBudget.maxLlmCalls ?? DEFAULT_RUN_BUDGET.maxLlmCalls,
      tokensUsed: 0,
      llmCalls: 0,
    },
  });
  const events = [...state.events, ...finalEvents(state)];
  for (const event of events) runEventSchema.parse(event);
  return {
    ...state,
    events,
    status: state.failure ? "failed" : "ok",
    counts: recorder.counts,
  };
}

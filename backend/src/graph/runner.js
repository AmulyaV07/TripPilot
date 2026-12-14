// Streams a graph run, forwarding stage progress and stage snapshots.
import { runEventSchema } from "@trippilot/shared/schemas";
import {
  DEFAULT_RUN_BUDGET,
  buildPlanningGraph,
  createRecorder,
  finalEvents,
} from "./graph.js";

export function runStarted(runId, input) {
  return {
    type: "run.started",
    runId,
    summary: `${input?.origin?.city ?? "Unknown origin"} to ${input?.destination?.city ?? "unknown destination"}`,
  };
}

export async function runPlanningStream({
  input,
  runId,
  tools,
  llm,
  preferences = null,
  seed = {},
  ledger,
  runBudget = {},
  clock = () => Date.now(),
  onEvent = () => {},
  onStage = () => {},
}) {
  const recorder = createRecorder();
  const graph = buildPlanningGraph({ tools, recorder, clock, llm, ledger });
  const started = runStarted(runId, input);
  const events = [runEventSchema.parse(started)];
  onEvent(events[0]);

  const stream = await graph.stream(
    {
      input,
      runId,
      events: [started],
      preferences,
      data: seed.data ?? {},
      replanCount: seed.replanCount ?? 0,
      critiqueCount: seed.critiqueCount ?? 0,
      runBudget: {
        maxTokens:
          runBudget.maxTokens ??
          seed.runBudget?.maxTokens ??
          DEFAULT_RUN_BUDGET.maxTokens,
        maxLlmCalls:
          runBudget.maxLlmCalls ??
          seed.runBudget?.maxLlmCalls ??
          DEFAULT_RUN_BUDGET.maxLlmCalls,
        tokensUsed: 0,
        llmCalls: 0,
      },
    },
    { streamMode: ["values", "custom"] },
  );

  let state = null;
  let emitted = 1;
  let stored = 0;
  for await (const chunk of stream) {
    const isTuple = Array.isArray(chunk) && typeof chunk[0] === "string";
    if (isTuple && chunk[0] === "custom") {
      const event = runEventSchema.parse(chunk[1]);
      events.push(event);
      onEvent(event);
      continue;
    }
    state = isTuple ? chunk[1] : chunk;

    const nextEvents = state?.events ?? [];
    for (; emitted < nextEvents.length; emitted += 1) {
      const event = nextEvents[emitted];
      if (event.type === "stage.started") continue; // Already sent by the custom stream.
      events.push(event);
      onEvent(event);
    }
    const stages = state?.stages ?? [];
    for (; stored < stages.length; stored += 1) {
      await onStage({ ...stages[stored], seq: stored }, state);
    }
  }

  for (const event of finalEvents(state ?? {})) {
    const parsed = runEventSchema.parse(event);
    events.push(parsed);
    onEvent(parsed);
  }

  return {
    state,
    events,
    counts: recorder.counts,
    status: state?.failure
      ? "failed"
      : state?.data?.final?.status === "partial"
        ? "partial"
        : "complete",
  };
}

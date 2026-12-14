// Reduces SSE run events, including the API's closing done event.
import { locationFailureSchema } from "@trippilot/shared/schemas";
import { RUN_STAGES, mapStage } from "./stages.js";

export { RUN_STAGES };

const STATUS_ORDER = {
  failed: 5,
  degraded: 4,
  running: 3,
  ok: 2,
  pending: 1,
  skipped: 0,
};

function worseStatus(current, next) {
  return STATUS_ORDER[next] > STATUS_ORDER[current] ? next : current;
}

export function initialRunState(runId) {
  return {
    runId,
    status: "idle",
    stages: RUN_STAGES.map((name) => ({
      name,
      status: "pending",
      durationMs: 0,
    })),
    messages: [],
    trace: [],
    places: [],
    itinerary: undefined,
    result: undefined,
  };
}

function updateStage(stages, name, patch) {
  return stages.map((stage) =>
    stage.name === name ? { ...stage, ...patch(stage) } : stage,
  );
}

function finishPending(stages) {
  return stages.map((stage) =>
    stage.status === "pending" || stage.status === "running"
      ? { ...stage, status: "skipped" }
      : stage,
  );
}

function failRun(state, { code, message, summary, location }) {
  const currentIndex = state.stages.findIndex(
    (stage) => stage.status === "failed" || stage.status === "running",
  );
  return {
    ...state,
    status: "failed",
    failure: { code, reason: code, message, ...(location ? { location } : {}) },
    stages: state.stages.map((stage, index) => {
      if (index === currentIndex && stage.status === "running") {
        return { ...stage, status: "failed", summary: summary ?? message };
      }
      if (stage.status !== "pending") return stage;
      if (currentIndex < 0) return { ...stage, status: "skipped" };
      return index > currentIndex
        ? { ...stage, status: "skipped" }
        : { ...stage, status: "skipped", summary: message };
    }),
  };
}

export function runReducer(state, event) {
  if (event.runId !== state.runId) return state;
  switch (event.type) {
    case "run.started":
      return {
        ...state,
        status: "running",
        messages: [...state.messages, event.summary],
      };
    case "stage.started": {
      const name = mapStage(event.stage);
      if (!name) return state;
      return {
        ...state,
        status: "running",
        trace: [...state.trace, event],
        stages: updateStage(state.stages, name, (stage) => ({
          status: worseStatus(stage.status, "running"),
          summary: undefined,
        })),
      };
    }
    case "stage.completed": {
      const name = mapStage(event.stage);
      if (!name) return state;
      return {
        ...state,
        trace: [...state.trace, event],
        stages: updateStage(state.stages, name, (stage) => ({
          status: event.status,
          durationMs: stage.durationMs + event.durationMs,
          summary: event.summary,
        })),
      };
    }
    case "message.delta":
      return { ...state, messages: [...state.messages, event.text] };
    case "places.found":
      return { ...state, places: event.places };
    case "itinerary.ready":
      return { ...state, itinerary: event.itinerary };
    case "run.completed":
      return {
        ...state,
        status: event.status === "ok" ? "completed" : "partial",
        totalCost: event.totalCost,
        budgetUsed: event.budgetUsed,
        stages: finishPending(state.stages),
      };
    case "run.failed":
      return failRun(state, {
        code: event.reason,
        message: event.message,
        summary: event.message,
      });
    case "done": {
      if (event.status === "failed") {
        const failure = event.failure ?? {};
        const code = failure.code ?? failure.reason ?? "UPSTREAM_FAILURE";
        const message =
          failure.userMessage ?? failure.message ?? "The run could not finish.";
        const failed = failRun(
          { ...state, result: event.result ?? state.result },
          {
            code,
            message,
            location: locationFailureSchema.safeParse(failure.location).data,
          },
        );
        return { ...failed, stages: finishPendingAfter(failed.stages) };
      }
      const result = event.result ?? {};
      return {
        ...state,
        status: event.status === "partial" ? "partial" : "completed",
        result,
        totalCost: result.budget?.totalCost ?? state.totalCost,
        budgetUsed: result.budget?.budgetUsed ?? state.budgetUsed,
        itinerary:
          result.final?.itinerary ?? result.itinerary ?? state.itinerary,
        stages: finishPending(state.stages),
      };
    }
    default:
      return state;
  }
}

// The API has already stopped; nothing can still be running.
function finishPendingAfter(stages) {
  return stages.map((stage) =>
    stage.status === "pending" || stage.status === "running"
      ? { ...stage, status: "skipped" }
      : stage,
  );
}

// Rebuilds a finished run from stored stage completions without opening a stream.
export function savedRunState(trip, records) {
  const runId = trip.runId;
  const state = records.reduce(
    (current, record) =>
      runReducer(current, {
        type: "stage.completed",
        runId,
        stage: record.stage,
        status: record.status,
        durationMs: record.durationMs,
        summary: record.summary,
      }),
    initialRunState(runId),
  );
  return runReducer(state, {
    type: "done",
    runId,
    status: trip.runStatus,
    failure: trip.failure,
    result: {
      final: {
        missing: trip.missing,
        plannerFallback: trip.plannerFallback,
        repairs: trip.repairs,
      },
    },
  });
}

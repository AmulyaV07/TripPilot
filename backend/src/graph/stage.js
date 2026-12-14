// Runs one graph stage and converts any failure into a typed result.
import { toStageError } from "../lib/stage-error.js";

export { toStageError };

export async function runStage({ state, name, clock, work, config, ledger }) {
  // A resumed run skips the stages that already finished, without redoing work.
  if (ledger?.shouldSkip(name)) return { stages: [], events: [] };
  const startedAt = clock();
  const started = { type: "stage.started", runId: state.runId, stage: name };
  try {
    config?.writer?.(started);
  } catch {
    // A closed stream must never break the run itself.
  }
  try {
    const outcome = (await work()) ?? {};
    const status = outcome.status ?? "ok";
    const durationMs = clock() - startedAt;
    const summary = outcome.summary ?? `${name} completed`;
    return {
      ...(outcome.state ?? {}),
      stages: [{ name, status, durationMs, summary }],
      events: [
        started,
        ...(outcome.events ?? []),
        {
          type: "stage.completed",
          runId: state.runId,
          stage: name,
          status,
          durationMs,
          summary,
        },
      ],
    };
  } catch (error) {
    const failure = toStageError(error);
    const durationMs = clock() - startedAt;
    return {
      failure,
      stages: [
        { name, status: "failed", durationMs, summary: failure.message },
      ],
      events: [
        started,
        {
          type: "stage.completed",
          runId: state.runId,
          stage: name,
          status: "failed",
          durationMs,
          summary: failure.message,
        },
      ],
    };
  }
}

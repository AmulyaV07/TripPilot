"use client";
// Provides use run frontend utilities.
import { useEffect, useState } from "react";
import { apiClient } from "../api";
import { initialRunState, runReducer } from "./reducer";
export function useRun(runId, scenario) {
  const [state, setState] = useState(() => initialRunState(runId));
  useEffect(() => {
    setState(initialRunState(runId));
    if (!runId) return undefined;
    const controller = new AbortController();
    void apiClient
      .subscribeToRun(
        runId,
        scenario,
        (event) => setState((current) => runReducer(current, event)),
        controller.signal,
      )
      .catch((error) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error
            ? error.message
            : "Run stream disconnected unexpectedly.";
        setState((current) =>
          runReducer(current, {
            type: "run.failed",
            runId,
            reason: error.code ?? "UpstreamError",
            message,
          }),
        );
      });
    return () => controller.abort();
  }, [runId, scenario]);
  return state;
}

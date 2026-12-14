"use client";
// Implements the run progress interface component.
import {
  Check,
  Circle,
  LoaderCircle,
  Minus,
  TriangleAlert,
  X,
} from "lucide-react";
import { Card } from "./ui/card";
import { describeFailure } from "../lib/run/failures";
import { TRACKER_STAGES } from "../lib/run/stages";
import { useDeveloperDetails } from "../lib/settings/developer-details.js";

const statusLabel = {
  pending: "Waiting",
  running: "In progress",
  ok: "Done",
  degraded: "Partial",
  failed: "Couldn't finish",
  skipped: "Skipped",
};

const agentLabels = {
  geocoding: "Destination lookup",
  transport: "Transport research",
  stay: "Accommodation research",
  weather: "Weather research",
  attractions: "Attractions research",
  food: "Food research",
  budget: "Budget check",
  planner: "Itinerary planner",
  critic: "Itinerary critic",
};
const traceLabel = (stage) =>
  agentLabels[stage === "resolve-places" ? "geocoding" : stage];

function StatusIcon({ status }) {
  const common = { "aria-hidden": true, className: "size-5 shrink-0" };
  switch (status) {
    case "running":
      return (
        <LoaderCircle {...common} className="size-5 shrink-0 animate-spin" />
      );
    case "ok":
      return <Check {...common} className="size-5 shrink-0 text-success" />;
    case "degraded":
      return (
        <TriangleAlert
          {...common}
          className="size-5 shrink-0 text-card-orange"
        />
      );
    case "failed":
      return <X {...common} className="size-5 shrink-0 text-danger" />;
    case "skipped":
      return <Minus {...common} className="size-5 shrink-0 text-muted" />;
    case "pending":
      return <Circle {...common} className="size-5 shrink-0 text-muted" />;
  }
}

function StageRow({ stage }) {
  const isInactive = stage.status === "pending" || stage.status === "skipped";
  return (
    <li
      aria-label={`${stage.label}: ${statusLabel[stage.status]}`}
      className={`run-stage ${isInactive ? "run-stage-inactive" : ""}`}
    >
      <StatusIcon status={stage.status} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="font-medium">{stage.label}</p>
          <span className="text-xs text-muted">
            {statusLabel[stage.status]}
          </span>
        </div>
      </div>
    </li>
  );
}

// A group of child stages is only as healthy as its worst child.
function groupStatus(children) {
  if (!children.length) return "pending";
  if (children.some((stage) => stage.status === "failed")) return "failed";
  if (children.some((stage) => stage.status === "running")) return "running";
  if (children.some((stage) => stage.status === "pending")) return "pending";
  if (children.every((stage) => stage.status === "skipped")) return "skipped";
  return children.some((stage) => stage.status === "degraded")
    ? "degraded"
    : "ok";
}

export function RunProgress({
  state,
  diagnostics = false,
  showAgentTrace = false,
  demo = false,
  compact = false,
}) {
  const showDeveloperDetails = useDeveloperDetails(
    (settings) => settings.showDeveloperDetails,
  );
  const guidance = describeFailure(state.failure);
  const technical = showDeveloperDetails || diagnostics;

  return (
    <Card
      aria-label="Trip planning progress"
      className={compact ? "p-4" : "p-5 sm:p-6"}
    >
      {!compact ? (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="display-font text-2xl font-semibold">
                {state.status === "running" || state.status === "idle"
                  ? "Building your trip"
                  : "Trip planning"}
              </h2>
            </div>
            <span
              className={`run-status run-status-${state.status}`}
              role="status"
            >
              {state.status === "completed"
                ? "Ready"
                : state.status === "partial"
                  ? "Partial plan"
                  : state.status === "failed"
                    ? "Couldn't finish"
                    : "Working on it…"}
            </span>
          </div>

          <ol aria-label="Planning overview" className="grid gap-1">
            {TRACKER_STAGES.map(({ key, label, children }) => (
              <StageRow
                key={key}
                stage={{
                  label,
                  status: groupStatus(
                    state.stages.filter((stage) =>
                      children.includes(stage.name),
                    ),
                  ),
                }}
              />
            ))}
          </ol>
        </>
      ) : null}

      {showAgentTrace ? (
        <section aria-label="Planning agents" className={compact ? "" : "mt-5"}>
          {!compact ? <h3 className="font-semibold">Planning agents</h3> : null}
          {demo ? (
            <p className="mb-2 text-sm text-muted-foreground">
              Sample execution from the browser demo.
            </p>
          ) : null}
          <ol className="grid gap-1 sm:grid-cols-2">
            {state.stages
              .filter((stage) => agentLabels[stage.name])
              .map((stage) => (
                <StageRow
                  key={stage.name}
                  stage={{ ...stage, label: agentLabels[stage.name] }}
                />
              ))}
          </ol>
        </section>
      ) : null}

      {state.failure ? (
        <div
          className="mt-5 rounded-2xl border border-danger/40 bg-danger/10 p-4"
          role="alert"
        >
          <p className="text-sm font-semibold text-danger">{guidance.title}</p>
          <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
            {guidance.change.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {showDeveloperDetails || diagnostics || showAgentTrace ? (
        <details className="mt-5 rounded-2xl border border-border p-4 text-sm">
          <summary className="cursor-pointer font-medium">
            {technical ? "Developer details" : "Agent execution trace"}
          </summary>
          <div className="mt-3 grid gap-2 break-words text-muted-foreground">
            {technical && state.runId ? (
              <p>
                Run ID <code>{state.runId}</code>
              </p>
            ) : null}
            {technical && state.failure ? (
              <p>
                <code>{state.failure.code ?? state.failure.reason}</code>{" "}
                {state.failure.message}
              </p>
            ) : null}
            {technical
              ? state.messages.map((message, index) => (
                  <p key={`${index}-${message}`}>{message}</p>
                ))
              : null}
            {!technical ? (
              <ol className="grid gap-2">
                {(state.trace ?? [])
                  .filter(
                    (event) =>
                      event.type === "stage.completed" &&
                      traceLabel(event.stage),
                  )
                  .map((event, index) => (
                    <li key={`${event.stage}-${index}`}>
                      {traceLabel(event.stage)} · {statusLabel[event.status]} ·{" "}
                      {event.durationMs} ms
                    </li>
                  ))}
              </ol>
            ) : (
              <ul className="grid gap-2">
                {state.stages.map((stage) => (
                  <li
                    key={stage.name}
                    aria-label={`${stage.name}: ${statusLabel[stage.status]}`}
                  >
                    <code>{stage.name}</code> · {statusLabel[stage.status]} ·{" "}
                    {stage.durationMs ?? 0} ms
                    {stage.summary ? <p>{stage.summary}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      ) : null}

      {(state.status === "completed" || state.status === "partial") &&
      typeof state.totalCost === "number" ? (
        <p className="mt-5 text-sm text-muted-foreground">
          Estimated total:{" "}
          {state.totalCost?.toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
          })}{" "}
          {typeof state.budgetUsed === "number"
            ? ` · ${Math.round(state.budgetUsed * 100)}% of budget used`
            : ""}
        </p>
      ) : null}
    </Card>
  );
}

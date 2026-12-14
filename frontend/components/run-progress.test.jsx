// @vitest-environment jsdom
// Tests the stage tracker against backend-shaped run events.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RunProgress } from "./run-progress";
import { initialRunState, runReducer } from "../lib/run/reducer";
import { useDeveloperDetails } from "../lib/settings/developer-details.js";

afterEach(() => {
  cleanup();
  useDeveloperDetails.setState({ showDeveloperDetails: false });
});

const RUN_ID = "run-tracker";

function stateFrom(events) {
  return events.reduce(runReducer, initialRunState(RUN_ID));
}

const started = (stage) => ({ type: "stage.started", runId: RUN_ID, stage });
const completed = (stage, status, durationMs = 10, summary = "done") => ({
  type: "stage.completed",
  runId: RUN_ID,
  stage,
  status,
  durationMs,
  summary,
});

describe("run progress tracker", () => {
  it("maps a live failure onto ok, failed and skipped stages", () => {
    const state = stateFrom([
      { type: "run.started", runId: RUN_ID, summary: "Starting run." },
      started("validate-request"),
      completed("validate-request", "ok", 8),
      started("resolve-places"),
      completed("resolve-places", "failed", 44, "Destination not found."),
      {
        type: "done",
        runId: RUN_ID,
        status: "failed",
        failure: {
          code: "UNKNOWN_ENTITY",
          userMessage: "Destination not found.",
        },
      },
    ]);
    render(<RunProgress state={state} />);

    expect(
      screen.getByLabelText("Understanding your trip: Couldn't finish"),
    ).toBeTruthy();
    expect(screen.queryByLabelText("validation: Done")).toBeNull();
    expect(screen.queryByText("Starting run.")).toBeNull();
    expect(screen.queryByText("Destination not found.")).toBeNull();
    expect(
      screen.getByLabelText("Finding ways to get there: Skipped"),
    ).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Couldn't finish");
    expect(screen.getByRole("alert").textContent).toContain(
      "We couldn't find that place",
    );
  });

  it("shows each milestone once without child stages or raw summaries", () => {
    const state = stateFrom([
      started("validate-request"),
      completed("validate-request", "ok", 8),
      started("resolve-places"),
      completed("resolve-places", "ok", 12),
      started("transport"),
      completed("transport", "ok", 300),
      started("stay"),
      completed("stay", "ok", 200),
      started("weather"),
      completed("weather", "degraded", 120, "No forecast."),
      started("attractions"),
      completed("attractions", "ok", 150),
      started("join-agents"),
      completed("join-agents", "ok", 5),
      started("budget"),
      completed("budget", "ok", 20),
      started("planner"),
      completed("planner", "ok", 700),
      started("critic"),
      completed("critic", "ok", 60),
      started("finalize-success"),
      completed("finalize-success", "ok", 3),
      { type: "done", runId: RUN_ID, status: "complete", result: {} },
    ]);
    render(<RunProgress state={state} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(
      screen.getByLabelText("Checking weather and places to visit: Partial"),
    ).toBeTruthy();
    expect(screen.queryByText("No forecast.")).toBeNull();
    expect(screen.queryByLabelText("transport: Done")).toBeNull();
    expect(screen.queryByText("Developer details")).toBeNull();
    expect(
      screen.getByLabelText("Building and reviewing the itinerary: Done"),
    ).toBeTruthy();
    expect(screen.getByText("Ready")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("re-opens the budget stage for each re-plan", () => {
    const state = stateFrom([
      started("budget"),
      completed("budget", "degraded", 40),
      started("relax-selection"),
      completed("relax-selection", "ok", 5),
      started("budget"),
      completed("budget", "failed", 35, "Still over budget."),
    ]);
    const budget = state.stages.find((stage) => stage.name === "budget");
    render(<RunProgress state={state} />);

    expect(budget.durationMs).toBe(80);
    expect(
      screen.getByLabelText(
        "Building and reviewing the itinerary: Couldn't finish",
      ),
    ).toBeTruthy();
  });

  it("offers internal stages in a collapsed disclosure after enabling developer details", () => {
    useDeveloperDetails.setState({ showDeveloperDetails: true });
    const state = stateFrom([
      started("transport"),
      completed("transport", "ok", 42, "7 transport options"),
    ]);
    render(<RunProgress state={state} />);

    const details = screen.getByText("Developer details").closest("details");
    expect(details.open).toBe(false);
    expect(details.textContent).toContain(RUN_ID);
    expect(details.textContent).toContain("42 ms");
    expect(details.textContent).toContain("7 transport options");
  });
});

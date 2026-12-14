// Checks itinerary math and user-visible outcomes for each demo run.
import { describe, expect, it } from "vitest";
import { fixtureTrips } from "../../lib/mock/fixtures.js";
import { runScenarioEvents } from "../../lib/run/scenarios.js";
import { initialRunState, runReducer } from "../../lib/run/reducer.js";
import {
  reorderDayItems,
  runTrust,
  tripRunPresentation,
} from "./trip-workspace.jsx";

describe("trip workspace", () => {
  it("reorders stops and recalculates the itinerary total", () => {
    const trip = fixtureTrips[0];
    const reordered = reorderDayItems(trip, 0, "day1-arrive", "day1-dinner");
    expect(reordered.itinerary.days[0].items.map((item) => item.id)).toEqual([
      "day1-fontainhas",
      "day1-dinner",
      "day1-arrive",
    ]);
    expect(reordered.itinerary.estimatedTotal).toBe(14100);
    const changed = {
      ...trip,
      itinerary: {
        ...trip.itinerary,
        days: trip.itinerary.days.map((day, index) =>
          index
            ? day
            : {
                ...day,
                items: day.items.map((item) =>
                  item.id === "day1-arrive"
                    ? { ...item, estimatedCost: 3100 }
                    : item,
                ),
              },
        ),
      },
    };
    expect(
      reorderDayItems(changed, 0, "day1-arrive", "day1-dinner").itinerary
        .estimatedTotal,
    ).toBe(14600);
  });

  it("counts only the references the critic actually rejected", () => {
    const repaired = runTrust({
      final: {
        repairs: [
          { code: "UNKNOWN_ENTITY", message: "Unknown entity hotel-atlantis" },
          { code: "BUDGET", message: "Over budget by ₹400" },
        ],
      },
    });
    expect(repaired.removed).toBe(1);
    expect(repaired.removedItems[0].message).toMatch(/hotel-atlantis/);
    expect(runTrust(undefined)).toEqual({ removed: 0, removedItems: [] });
  });

  it("names the missing data in a partial plan", () => {
    const state = {
      status: "partial",
      result: { final: { missing: ["weather", "stays"] } },
    };
    expect(tripRunPresentation(state).label).toBe(
      "Partial plan: weather, stays unavailable.",
    );
  });

  it.each([
    ["happy", "completed", "complete"],
    ["weather_down", "partial", "partial"],
    ["transport_down", "failed", "failed"],
    ["budget_too_low", "failed", "failed"],
    ["hallucination", "completed", "complete"],
  ])("shows the right outcome for %s", (scenario, status, presentationKind) => {
    const runId = `test-${scenario}`;
    const result = runScenarioEvents(scenario, runId).reduce(
      runReducer,
      initialRunState(runId),
    );
    expect(result.status).toBe(status);
    expect(tripRunPresentation(result).kind).toBe(presentationKind);
    if (status === "failed") {
      expect(result.failure?.reason).toBeTruthy();
      expect(result.stages.some((stage) => stage.status === "skipped")).toBe(
        true,
      );
    }
  });
});

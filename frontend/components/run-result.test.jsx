// @vitest-environment jsdom
// Tests that the run result renders the planner and critic output.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RunResult } from "./run-result";
import { initialRunState, runReducer } from "../lib/run/reducer";

afterEach(cleanup);

const RUN_ID = "run-result-demo";

const state = [
  {
    type: "done",
    runId: RUN_ID,
    status: "partial",
    result: {
      status: "partial",
      final: {
        status: "partial",
        missing: ["weather"],
        warnings: [
          { code: "COVERAGE", message: "Return leg is outbound-only" },
        ],
        repairs: [
          { code: "UNKNOWN_ENTITY", message: "Unknown entity hotel-atlantis" },
        ],
        itinerary: {
          currency: "INR",
          estimatedTotal: 14100,
          days: [
            {
              date: "2027-01-18",
              items: [
                {
                  id: "day1",
                  title: "Arrive and explore Fontainhas",
                  entityIds: ["place-fontainhas"],
                  estimatedCost: 4600,
                },
              ],
            },
          ],
        },
      },
      budget: {
        currency: "INR",
        budget: 15000,
        travelers: 2,
        nights: 3,
        days: 4,
        mode: "budget-mode",
        selected: { transportId: null, stayId: "stay-hosteller" },
        lines: {
          transport: 7300,
          stay: 4000,
          food: 1200,
          localTravel: 600,
          entryFees: 300,
        },
        subtotal: 13400,
        buffer: 200,
        total: 13600,
        assumptions: {
          foodPerDayPerTraveler: 600,
          localTravelPerDay: 300,
          entryFeePerAttraction: 150,
          maxPaidAttractions: 2,
          bufferPercent: 0.05,
        },
      },
      warnings: [],
    },
  },
].reduce(runReducer, initialRunState(RUN_ID));

describe("run result", () => {
  it("shows the itinerary, budget, missing data and critic repairs", () => {
    render(<RunResult state={state} />);

    expect(screen.getByText("Arrive and explore Fontainhas")).toBeTruthy();
    expect(screen.getByText("₹13,600")).toBeTruthy();
    expect(screen.getByText(/missing weather/)).toBeTruthy();
    expect(screen.getByText("Return leg is outbound-only")).toBeTruthy();
    expect(
      screen.getByText("Fixed: Unknown entity hotel-atlantis"),
    ).toBeTruthy();
    expect(
      screen.getByText("budget-mode · 2 travellers · 3 nights"),
    ).toBeTruthy();
  });

  it("renders nothing before a run has a result", () => {
    const { container } = render(<RunResult state={initialRunState(RUN_ID)} />);
    expect(container.textContent).toBe("");
  });
});

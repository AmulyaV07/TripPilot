// @vitest-environment jsdom
// Test that banned developer words don't appear in rendered text on main pages.
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { RunProgress } from "./run-progress.jsx";
import { RunResult } from "./run-result.jsx";
import { TrustSummary } from "./trips/trust-summary.jsx";
import { WhyThisDrawer } from "./trips/why-this-drawer.jsx";

const BANNED_WORDS = [
  "runId",
  "run id",
  "run_id",
  "stage",
  "agent",
  "schema",
  "fixture",
  "mock",
  "demo mode",
  "entity id",
  "entity_id",
  "payload",
  "SSE",
  "event",
  "token",
  "JSON",
  "null",
  "undefined",
  "gate",
  "critic",
  "planner",
  "degraded",
  "GateFailure",
  "UpstreamError",
  "ValidationError",
  "entityIds",
  "entity_id",
];

function getAllText(element) {
  return element.textContent || "";
}

describe("Banned words check", () => {
  it("RunProgress does not render banned words", () => {
    const state = {
      runId: "run-abc123",
      status: "completed",
      stages: [
        {
          name: "understanding",
          label: "Understanding your trip",
          status: "ok",
          durationMs: 10,
          summary: "All valid",
        },
        {
          name: "finding-transport",
          label: "Finding ways to get there",
          status: "ok",
          durationMs: 200,
          summary: "Flight found",
        },
        {
          name: "choosing-stay",
          label: "Choosing places to stay",
          status: "ok",
          durationMs: 150,
          summary: "Stay found",
        },
        {
          name: "picking-activities",
          label: "Picking things to do",
          status: "ok",
          durationMs: 100,
          summary: "Attractions found",
        },
        {
          name: "checking-budget",
          label: "Checking everything fits your budget",
          status: "ok",
          durationMs: 50,
          summary: "Within budget",
        },
      ],
      messages: [],
      failure: null,
      totalCost: 15000,
      budgetUsed: 0.8,
    };
    const { container } = render(<RunProgress state={state} />);
    const text = getAllText(container);
    const found = BANNED_WORDS.filter((word) =>
      text.toLowerCase().includes(word.toLowerCase()),
    );
    expect(found).toEqual([]);
  });

  it("RunResult does not render banned words", () => {
    const state = {
      runId: "run-abc123",
      status: "completed",
      result: {
        final: {
          status: "complete",
          itinerary: {
            days: [
              {
                date: "2027-02-01",
                items: [{ id: "1", title: "Fly to Goa", estimatedCost: 3650 }],
              },
            ],
            currency: "INR",
          },
          breakdown: {
            mode: "standard",
            travelers: 1,
            nights: 4,
            lines: {
              transport: 3650,
              stay: 7600,
              food: 1200,
              localTravel: 600,
              entryFees: 500,
            },
            buffer: 1355,
            budget: 15000,
            total: 14905,
            currency: "INR",
            assumptions: {
              foodPerDayPerTraveler: 300,
              localTravelPerDay: 150,
              entryFeePerAttraction: 250,
              maxPaidAttractions: 2,
              bufferPercent: 0.1,
            },
          },
        },
      },
      itinerary: null,
    };
    const { container } = render(<RunResult state={state} />);
    const text = getAllText(container);
    const found = BANNED_WORDS.filter((word) =>
      text.toLowerCase().includes(word.toLowerCase()),
    );
    expect(found).toEqual([]);
  });

  it("TrustSummary does not render banned words", () => {
    const { container } = render(
      <TrustSummary
        verified={5}
        estimated={10}
        removed={2}
        removedItems={[
          {
            code: "UNKNOWN_ENTITY",
            message: "Hotel Atlantis Grand was not found",
          },
        ]}
      />,
    );
    const text = getAllText(container);
    const found = BANNED_WORDS.filter((word) =>
      text.toLowerCase().includes(word.toLowerCase()),
    );
    expect(found).toEqual([]);
  });

  it("WhyThisDrawer does not render banned words when developer details off", () => {
    const { container } = render(
      <WhyThisDrawer
        item={{ title: "Fly to Goa", id: "flight-1" }}
        place={{
          name: "Flight to Goa",
          source: "TripPilot",
          id: "flight-1",
          fetchedAt: "2027-01-01",
          checks: ["valid"],
          confidence: "high",
        }}
      />,
    );
    const text = getAllText(container);
    const found = BANNED_WORDS.filter((word) =>
      text.toLowerCase().includes(word.toLowerCase()),
    );
    expect(found).toEqual([]);
  });
});

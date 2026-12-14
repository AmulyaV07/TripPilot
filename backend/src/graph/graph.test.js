// Tests the gated planning graph: happy, blocked, invalid and degraded runs.
import { describe, expect, it } from "vitest";
import { createMockToolset } from "../tools/index.js";
import { runPlan } from "./graph.js";

const request = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-04",
  travelers: 2,
  budget: 50000,
};

describe("planning graph", () => {
  it("runs every stage for a resolvable trip", async () => {
    const result = await runPlan({
      input: request,
      tools: createMockToolset(),
    });

    expect(result.status).toBe("ok");
    const statuses = Object.fromEntries(
      result.stages.map((stage) => [stage.name, stage.status]),
    );
    expect(statuses).toMatchObject({
      "validate-request": "ok",
      "resolve-places": "ok",
      transport: "ok",
      stay: "ok",
      weather: "ok",
      attractions: "ok",
      "join-agents": "ok",
    });
    expect(result.counts).toEqual({
      geocode: 2,
      flights: 1,
      routing: 1,
      stays: 1,
      weather: 1,
      attractions: 1,
      food: 1,
    });
    expect(result.events[0]).toMatchObject({ type: "run.started" });
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
  });

  it("stops at an unknown destination with zero downstream calls", async () => {
    const result = await runPlan({
      input: { ...request, destination: { city: "Atlantis" } },
      tools: createMockToolset(),
    });

    expect(result.status).toBe("failed");
    expect(result.failure).toMatchObject({
      name: "GateFailure",
      code: "UNKNOWN_ENTITY",
    });
    expect(result.stages).toHaveLength(2);
    expect(result.stages[1].status).toBe("failed");
    expect(result.counts.geocode).toBe(2);
    expect(result.counts.flights ?? 0).toBe(0);
    expect(result.counts.stays ?? 0).toBe(0);
    expect(result.events.at(-1)).toMatchObject({
      type: "run.failed",
      reason: "GateFailure",
    });
  });

  it("stops before any tool call when the request is invalid", async () => {
    const result = await runPlan({
      input: { ...request, travelers: 0 },
      tools: createMockToolset(),
    });

    expect(result.failure).toMatchObject({ name: "ValidationError" });
    expect(result.stages).toHaveLength(1);
    expect(result.counts).toEqual({});
    expect(result.events.at(-1)).toMatchObject({
      type: "run.failed",
      reason: "ValidationError",
    });
  });

  it("keeps ground options when no flight route exists", async () => {
    const result = await runPlan({
      input: { ...request, origin: { city: "Kochi", country: "India" } },
      tools: createMockToolset(),
    });

    const join = result.stages.find((stage) => stage.name === "join-agents");
    expect(join).toMatchObject({ status: "ok" });
    // No flight fixtures for Kochi to Goa, but train, bus and road remain.
    expect(
      result.data.offers.flights.options.some(
        (option) => option.mode === "flight",
      ),
    ).toBe(false);
    const modes = result.data.agents.transport.data.options.map(
      (option) => option.mode,
    );
    expect(modes).toEqual(expect.arrayContaining(["train", "bus", "cab"]));
    // Kochi to Goa is beyond the self-drive limit in the config table.
    expect(modes).not.toContain("self-drive");
    expect(result.counts.flights).toBe(1);
    expect(result.counts.stays).toBe(1);
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
  });
});

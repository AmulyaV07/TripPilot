// Tests the specialist agents and the parallel branch failure matrix.
import { describe, expect, it } from "vitest";
import { UpstreamError } from "@trippilot/shared/schemas";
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

function brokenTools(names) {
  const tools = createMockToolset();
  for (const name of names) {
    tools[name] = {
      ...tools[name],
      run: async () => {
        throw new UpstreamError(`${name} is unavailable`);
      },
    };
  }
  return tools;
}

const stageStatus = (result) =>
  Object.fromEntries(result.stages.map((stage) => [stage.name, stage.status]));

const agentNames = ["transport", "stay", "weather", "attractions"];

describe("specialist agents", () => {
  it("runs the research agents in parallel and joins their outputs", async () => {
    const result = await runPlan({
      input: request,
      tools: createMockToolset(),
    });

    const statuses = stageStatus(result);
    for (const name of agentNames) {
      expect(statuses[name]).toBe("ok");
    }
    expect(statuses["join-agents"]).toBe("ok");
    expect(result.status).toBe("ok");
    expect(result.data.agents.transport.data.options.length).toBeGreaterThan(0);
    expect(result.data.agents.stay.data.nights).toBe(3);
    expect(result.data.agents.weather.data.days).toHaveLength(4);
    expect(result.data.agents.attractions.data.places.length).toBeGreaterThan(
      0,
    );
    expect(result.data.offers.totalCost).toBeGreaterThan(0);
    expect(result.counts).toEqual({
      geocode: 2,
      flights: 1,
      routing: 1,
      stays: 1,
      weather: 1,
      attractions: 1,
      food: 1,
    });
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
    expect(result.events.some((event) => event.type === "places.found")).toBe(
      true,
    );
  });

  it("persists dining research without changing the itinerary or meal allowance", async () => {
    const places = [
      {
        id: "osm-node-10",
        type: "restaurant",
        name: "QA restaurant",
        lat: 15.2993,
        lng: 74.124,
        source: "OpenStreetMap via Photon",
      },
    ];
    const tools = {
      ...createMockToolset(),
      food: {
        run: async () => ({ places, source: "OpenStreetMap via Photon" }),
      },
    };
    const result = await runPlan({ input: request, tools });
    const baseline = await runPlan({
      input: request,
      tools: createMockToolset(),
    });
    expect(result.data.agents.food.data.places).toEqual(places);
    expect(result.data.final.itinerary).toEqual(baseline.data.final.itinerary);
    expect(result.data.final.breakdown.lines.food).toEqual(
      baseline.data.final.breakdown.lines.food,
    );
  });

  it("keeps the trip complete if restaurant search fails", async () => {
    const result = await runPlan({
      input: request,
      tools: brokenTools(["food"]),
    });
    expect(stageStatus(result).food).toBe("degraded");
    expect(result.data.final.sources.food).toBe("Unavailable");
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
  });

  it("continues with a partial run when weather fails", async () => {
    const result = await runPlan({
      input: request,
      tools: brokenTools(["weather"]),
    });

    expect(stageStatus(result).weather).toBe("degraded");
    expect(stageStatus(result)["join-agents"]).toBe("ok");
    expect(result.status).toBe("ok");
    expect(result.data.agents.weather).toMatchObject({
      status: "degraded",
      data: null,
    });
    expect(result.data.agents.transport.data.options.length).toBeGreaterThan(0);
    expect(result.data.offers.weather).toBeNull();
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "partial",
    });
  });

  it("continues with a partial run when attractions fail", async () => {
    const result = await runPlan({
      input: request,
      tools: brokenTools(["attractions"]),
    });

    expect(stageStatus(result).attractions).toBe("degraded");
    expect(result.events.some((event) => event.type === "places.found")).toBe(
      false,
    );
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "partial",
    });
  });

  it("still offers ground transport when the flight provider fails", async () => {
    const result = await runPlan({
      input: request,
      tools: brokenTools(["flights"]),
    });

    // A dead flight provider must not hide trains, buses or road options.
    expect(result.status).toBe("ok");
    expect(stageStatus(result).transport).toBe("ok");
    expect(
      result.data.agents.transport.data.options.map((option) => option.mode),
    ).not.toContain("flight");
    expect(result.data.agents.transport.data.options.length).toBeGreaterThan(0);
    expect(result.events.at(-1)).toMatchObject({ type: "run.completed" });
  });

  it("fails the run when no stay can be found", async () => {
    const result = await runPlan({
      input: request,
      tools: brokenTools(["stays"]),
    });

    expect(result.status).toBe("failed");
    expect(result.failure).toMatchObject({ name: "UpstreamError" });
    expect(stageStatus(result).stay).toBe("failed");
    expect(result.data.offers).toBeUndefined();
    expect(result.events.at(-1)).toMatchObject({
      type: "run.failed",
      reason: "UpstreamError",
    });
  });
});

// Tests the demo-only scenario header and its setup function.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createMockLlm } from "../llm/llm.js";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";
import { createToolset } from "../tools/index.js";
import { scenarioSetup } from "./scenarios.js";

const config = {
  WEB_ORIGIN: "http://localhost:5173",
  API_RATE_LIMIT_MAX: 1000,
  DEMO_MODE: true,
  LLM_PROVIDER: "gemini",
  LLM_MODEL: "gemini-2.5-flash",
  LLM_API_KEY: undefined,
  PLANNER_MAX_TOKENS: 8000,
  PLANNER_MAX_CALLS: 5,
};

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-05",
  travelers: 1,
  budget: 15000,
};

async function appFor(overrides = {}) {
  const repository = createMemoryRepository();
  const app = await buildApp({
    repository,
    config: { ...config, ...overrides },
    llm: createMockLlm({ script: [{ kind: "grounded" }] }),
  });
  await app.ready();
  return app.server;
}

async function waitForRun(visitor, runId, timeoutMs = 4000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const response = await visitor.get(`/api/trips/${runId}`).expect(200);
    if (response.body.status !== "running") return response.body;
    if (Date.now() > deadline) throw new Error("run did not finish in time");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe("demo scenarios", () => {
  it("fails at place resolution for the Atlantis scenario", async () => {
    const server = await appFor();
    const visitor = request.agent(server);
    const created = await visitor
      .post("/api/trips")
      .set("x-trippilot-scenario", "atlantis")
      .send(trip);

    expect(created.status).toBe(202);
    expect(created.body.scenario).toBe("atlantis");
    const run = await waitForRun(visitor, created.body.runId);
    expect(run.status).toBe("failed");
    expect(run.failure.code).toBe("UNKNOWN_ENTITY");
  });

  it("fails validation for the past date scenario", async () => {
    const server = await appFor();
    const visitor = request.agent(server);
    const created = await visitor
      .post("/api/trips")
      .set("x-trippilot-scenario", "past_date")
      .send(trip);
    const run = await waitForRun(visitor, created.body.runId);

    expect(run.status).toBe("failed");
    expect(run.failure.code).toBe("INVALID_REQUEST");
  });

  it("leaves the request untouched when demo mode is off", () => {
    const tools = createToolset({ config: { DEMO_MODE: true } });
    const setup = scenarioSetup({
      scenario: "atlantis",
      demoMode: false,
      input: trip,
      tools,
    });

    expect(setup.scenario).toBeNull();
    expect(setup.input).toEqual(trip);
    expect(setup.tools).toBe(tools);
    expect(setup.llm).toBeNull();
  });

  it.each([
    ["weather_down", "weather"],
    ["transport_down", "flights"],
  ])("breaks the %s scenario's %s tool", (scenario, tool) => {
    const tools = createToolset({ config: { DEMO_MODE: true } });
    const setup = scenarioSetup({
      scenario,
      demoMode: true,
      input: trip,
      tools,
    });

    expect(setup.tools[tool]).not.toBe(tools[tool]);
    expect(setup.scenario).toBe(scenario);
  });
});

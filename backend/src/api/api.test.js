// Tests the API: validation, streaming order, stored stages and resume.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createMockLlm } from "../llm/llm.js";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";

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
  budget: 30000,
};

async function appFor({ llm, overrides = {} } = {}) {
  const repository = createMemoryRepository();
  const app = await buildApp({
    repository,
    config: { ...config, ...overrides },
    llm: llm ?? createMockLlm({ script: [{ kind: "grounded" }] }),
  });
  await app.ready();
  return { app, server: app.server, repository };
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

const sseParser = (response, callback) => {
  let body = "";
  response.setEncoding("utf8");
  response.on("data", (chunk) => {
    body += chunk;
  });
  response.on("end", () => callback(null, body));
};

function parseSse(body) {
  return body
    .split("\n\n")
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => block.split("\n").find((line) => line.startsWith("data: ")))
    .filter(Boolean)
    .map((line) => JSON.parse(line.slice("data: ".length)));
}

describe("trip API", () => {
  it("rejects an invalid body with a clear 400", async () => {
    const { server } = await appFor();
    const response = await request(server)
      .post("/api/trips")
      .send({ ...trip, travelers: 0 });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("INVALID_REQUEST");
    expect(response.body.userMessage).toMatch(/invalid/i);
    expect(response.body.issues[0].path).toBe("travelers");
    expect(response.body.stack).toBeUndefined();
  });

  it("accepts a valid body and returns a run id", async () => {
    const { server } = await appFor();
    const visitor = request.agent(server);
    const response = await visitor.post("/api/trips").send(trip);

    expect(response.status).toBe(202);
    expect(response.body.runId).toMatch(/^run-/);
    await waitForRun(visitor, response.body.runId);
  });

  it("streams stage events in order and ends with done", async () => {
    const { server } = await appFor();
    const visitor = request.agent(server);
    const created = await visitor.post("/api/trips").send(trip);
    const runId = created.body.runId;
    await waitForRun(visitor, runId);

    const stream = await visitor
      .get(`/api/trips/${runId}/events`)
      .buffer(true)
      .parse(sseParser);
    const events = parseSse(stream.text ?? stream.body);

    expect(events[0]).toMatchObject({
      type: "stage.started",
      stage: "validate-request",
    });
    expect(events[1]).toMatchObject({
      type: "stage.completed",
      stage: "validate-request",
      status: "ok",
    });
    expect(events.at(-1)).toMatchObject({ type: "done", status: "complete" });
    const finished = events.filter((event) => event.type === "stage.completed");
    expect(finished.map((event) => event.stage)).toContain("planner");
    expect(finished.map((event) => event.stage)).toContain("critic");
    expect(
      events.some(
        (event) => event.type === "stage.started" && event.stage === "planner",
      ),
    ).toBe(true);
  });

  it("streams a failed run for an unknown destination", async () => {
    const { server } = await appFor();
    const visitor = request.agent(server);
    const created = await visitor
      .post("/api/trips")
      .send({ ...trip, destination: { city: "Atlantis" } });
    const runId = created.body.runId;
    const run = await waitForRun(visitor, runId);

    expect(run.status).toBe("failed");
    expect(run.failure).toMatchObject({ code: "UNKNOWN_ENTITY" });

    const stream = await visitor
      .get(`/api/trips/${runId}/events`)
      .buffer(true)
      .parse(sseParser);
    const events = parseSse(stream.text ?? stream.body);
    const failedStage = events.find(
      (event) => event.type === "stage.completed" && event.status === "failed",
    );
    expect(failedStage.stage).toBe("resolve-places");
    expect(events.at(-1)).toMatchObject({ type: "done", status: "failed" });
  });

  it("stores every stage of a finished run with its status", async () => {
    const { server, repository } = await appFor();
    const visitor = request.agent(server);
    const created = await visitor.post("/api/trips").send(trip);
    const runId = created.body.runId;
    await waitForRun(visitor, runId);

    const records = await repository.listStageRecords(runId);
    const stages = records.map((record) => record.stage);
    for (const stage of [
      "validate-request",
      "resolve-places",
      "join-agents",
      "budget",
      "planner",
      "critic",
      "finalize-success",
    ]) {
      expect(stages).toContain(stage);
    }
    expect(
      records.every((record) => typeof record.durationMs === "number"),
    ).toBe(true);
    expect(
      records.every((record) => ["ok", "degraded"].includes(record.status)),
    ).toBe(true);
    expect(records.some((record) => record.stage === "budget")).toBe(true);
  });

  it("lists finished runs newest first with their result", async () => {
    const { server } = await appFor();
    // Runs belong to the visitor that started them, so one agent lists both.
    const visitor = request.agent(server);
    const first = await visitor.post("/api/trips").send(trip);
    await waitForRun(visitor, first.body.runId);
    const second = await visitor
      .post("/api/trips")
      .send({ ...trip, destination: { city: "Atlantis" } });
    await waitForRun(visitor, second.body.runId);

    const response = await visitor.get("/api/trips");
    expect(response.status).toBe(200);
    expect(response.body.runs).toHaveLength(2);
    expect(response.body.runs[0].runId).toBe(second.body.runId);
    expect(response.body.runs[0].status).toBe("failed");
    expect(response.body.runs[1].request.destination.city).toBe("Goa");
    expect(response.body.runs[1].result.final.itinerary.days.length).toBe(5);
  });

  it("returns the stage data the agents produced", async () => {
    const { server } = await appFor();
    const visitor = request.agent(server);
    const created = await visitor.post("/api/trips").send(trip);
    const runId = created.body.runId;
    await waitForRun(visitor, runId);

    const response = await visitor.get(`/api/trips/${runId}/stages`);
    expect(response.status).toBe(200);
    const byName = Object.fromEntries(
      response.body.stages.map((stage) => [stage.stage, stage]),
    );
    expect(byName.budget.data.budget.breakdown.total).toBeGreaterThan(0);
    expect(
      byName["join-agents"].data.agents.transport.data.options.length,
    ).toBeGreaterThan(0);
    expect(byName.weather.data.agents.weather.data.days.length).toBeGreaterThan(
      0,
    );
    expect(byName.planner.data.planner.trace.promptVersion).toBe("planner.v1");
  });

  it("answers 404 for the stages of an unknown run", async () => {
    const { server } = await appFor();
    const response = await request(server).get("/api/trips/run-missing/stages");
    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
  });

  it("stores a failed run with its failing stage", async () => {
    const { server, repository } = await appFor();
    const visitor = request.agent(server);
    const created = await visitor
      .post("/api/trips")
      .send({ ...trip, destination: { city: "Atlantis" } });
    const runId = created.body.runId;
    await waitForRun(visitor, runId);

    const records = await repository.listStageRecords(runId);
    const failed = records.filter((record) => record.status === "failed");
    expect(failed).toHaveLength(1);
    expect(failed[0].stage).toBe("resolve-places");
    expect(failed[0].errors[0].code).toBe("UNKNOWN_ENTITY");
  });

  it("resumes without re-running completed stages", async () => {
    const llm = createMockLlm({
      script: [
        { kind: "grounded", usage: { inputTokens: 9000, outputTokens: 200 } },
        { kind: "grounded" },
      ],
    });
    const { server, repository } = await appFor({
      llm,
      overrides: { PLANNER_MAX_TOKENS: 500 },
    });

    const visitor = request.agent(server);
    const created = await visitor.post("/api/trips").send(trip);
    const runId = created.body.runId;
    const failed = await waitForRun(visitor, runId);
    expect(failed.status).toBe("failed");
    expect(failed.failure.code).toBe("RUN_LIMIT");

    const before = await repository.listStageRecords(runId);
    const firstAttempt = before.length;

    const resumed = await visitor.post(`/api/trips/${runId}/resume`);
    expect(resumed.status).toBe(202);
    expect(resumed.body.skippedStages).toEqual(
      expect.arrayContaining(["validate-request", "budget"]),
    );

    const done = await waitForRun(visitor, runId);
    expect(done.status).toBe("complete");

    const after = await repository.listStageRecords(runId);
    const secondAttempt = after.slice(firstAttempt);
    expect(secondAttempt.map((record) => record.stage)).not.toContain(
      "validate-request",
    );
    expect(secondAttempt.map((record) => record.stage)).not.toContain(
      "join-agents",
    );
    expect(secondAttempt.map((record) => record.stage)).toContain("planner");
    expect(
      after.filter((record) => record.stage === "join-agents"),
    ).toHaveLength(1);
  });

  it("answers health without secrets or stack traces", async () => {
    const { server } = await appFor();
    const response = await request(server).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(JSON.stringify(response.body)).not.toMatch(/postgres|secret|key/i);
  });

  it("reports an unavailable repository without exposing the database error", async () => {
    const { server, repository } = await appFor();
    repository.checkHealth = async () => {
      throw new Error("database connection details");
    };

    const response = await request(server).get("/api/health").expect(503);
    expect(response.body).toEqual({
      status: "unavailable",
      repository: "memory",
    });
  });
});

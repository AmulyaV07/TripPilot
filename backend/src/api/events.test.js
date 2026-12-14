// Tests the events route: fixtures in demo mode and honest empty lists.
import { afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";

const config = {
  WEB_ORIGIN: "http://localhost:5173",
  API_RATE_LIMIT_MAX: 1000,
  DEMO_MODE: true,
  LLM_MODEL: "gemini-2.5-flash",
  PLANNER_MAX_TOKENS: 8000,
  PLANNER_MAX_CALLS: 5,
  SESSION_SECRET: "events-test-secret-value",
};

const apps = [];
afterEach(async () => {
  while (apps.length) await apps.pop().close();
});

async function appFor(overrides = {}) {
  const app = await buildApp({
    repository: createMemoryRepository(),
    config: { ...config, ...overrides },
  });
  await app.ready();
  apps.push(app);
  return app;
}

describe("events", () => {
  it("lists the demo events for a city and its dates", async () => {
    const app = await appFor();
    const response = await request(app.server).get(
      "/api/events?city=Goa&from=2027-04-01&to=2027-04-04",
    );
    expect(response.status).toBe(200);
    expect(response.body.source).toBe("fixtures");
    expect(response.body.events.map((event) => event.name)).toEqual([
      "Sunset Sessions at Chapora",
      "Fontainhas Art Walk",
    ]);
    expect(response.body.note).toBeNull();
  });

  it("says honestly when there is no coverage", async () => {
    const app = await appFor();
    const response = await request(app.server).get(
      "/api/events?city=Shillong&from=2027-04-01&to=2027-04-04",
    );
    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
    expect(response.body.note).toContain("No listed events in Shillong");
  });

  it("leaves out events outside the requested dates", async () => {
    const app = await appFor();
    const response = await request(app.server).get(
      "/api/events?city=Goa&from=2027-05-01&to=2027-05-02",
    );
    expect(response.body.events).toEqual([]);
  });

  it("rejects a missing city or a malformed date", async () => {
    const app = await appFor();
    expect((await request(app.server).get("/api/events")).status).toBe(400);
    const bad = await request(app.server).get(
      "/api/events?city=Goa&from=April&to=2027-04-04",
    );
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("INVALID_REQUEST");
  });
});

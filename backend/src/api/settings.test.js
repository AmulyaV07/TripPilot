// Tests visitor settings, trip preferences, the data screen and contact.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createMockLlm } from "../llm/llm.js";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";

const config = {
  WEB_ORIGIN: "http://localhost:5173",
  API_RATE_LIMIT_MAX: 1000,
  DEMO_MODE: true,
  LLM_MODEL: "gemini-2.5-flash",
  PLANNER_MAX_TOKENS: 8000,
  PLANNER_MAX_CALLS: 5,
  SESSION_SECRET: "settings-test-secret-value",
};

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-04-01",
  returnDate: "2027-04-04",
  travelers: 1,
  budget: 40000,
};

async function appFor() {
  const app = await buildApp({
    repository: createMemoryRepository(),
    config,
    llm: createMockLlm({ script: [{ kind: "grounded" }] }),
  });
  await app.ready();
  return app;
}

async function finishedRun(agent) {
  const started = await agent.post("/api/trips").send(trip);
  const { runId } = started.body;
  const deadline = Date.now() + 5000;
  for (;;) {
    const response = await agent.get(`/api/trips/${runId}`);
    if (response.body.status !== "running") return response.body;
    if (Date.now() > deadline) throw new Error("run did not finish in time");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe("visitor settings", () => {
  it("returns defaults and saves each setting", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);

    const profile = await agent.get("/api/settings/profile");
    expect(profile.status).toBe(200);
    expect(profile.body.name).toBe("TripPilot traveler");

    const savedProfile = await agent
      .put("/api/settings/profile")
      .send({ ...profile.body, name: "Asha" });
    expect(savedProfile.body.name).toBe("Asha");

    const preferences = await agent.get("/api/settings/preferences");
    expect(preferences.body).toMatchObject({
      currency: "INR",
      defaultTravelers: 2,
    });
    const savedPreferences = await agent
      .put("/api/settings/preferences")
      .send({ ...preferences.body, pace: "relaxed" });
    expect(savedPreferences.body.pace).toBe("relaxed");

    const assistant = await agent.put("/api/settings/assistant").send({
      ...(await agent.get("/api/settings/assistant")).body,
      tone: "concise",
    });
    expect(assistant.body.tone).toBe("concise");

    const notifications = await agent.put("/api/settings/notifications").send({
      ...(await agent.get("/api/settings/notifications")).body,
      priceAlerts: { inApp: false, email: false },
    });
    expect(notifications.body.priceAlerts).toEqual({
      inApp: false,
      email: false,
    });

    const reread = await agent.get("/api/settings/profile");
    expect(reread.body.name).toBe("Asha");
  });

  it("rejects an invalid setting body", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);
    const response = await agent
      .put("/api/settings/preferences")
      .send({ currency: "DOGE", pace: "wild" });
    expect(response.status).toBe(400);
    expect(response.body.code).toBe("INVALID_REQUEST");
  });

  it("keeps each visitor's settings separate", async () => {
    const app = await appFor();
    const first = request.agent(app.server);
    const second = request.agent(app.server);
    await first.put("/api/settings/profile").send({
      ...(await first.get("/api/settings/profile")).body,
      name: "Asha",
    });

    expect((await second.get("/api/settings/profile")).body.name).toBe(
      "TripPilot traveler",
    );
  });

  it("manages remembered preferences", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);
    const repository = createMemoryRepository();
    await repository.saveVisitorSetting("unused", "profile", {});

    expect((await agent.get("/api/settings/remembered")).body).toEqual([]);
    expect(
      (await agent.delete("/api/settings/remembered/missing")).status,
    ).toBe(404);
    expect((await agent.delete("/api/settings/remembered")).status).toBe(200);
  });
});

describe("trip preferences", () => {
  it("saves and reads preferences for one trip", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);
    const run = await finishedRun(agent);

    expect(
      (await agent.get(`/api/trips/${run.runId}/preferences`)).body,
    ).toBeNull();

    const saved = await agent
      .put(`/api/trips/${run.runId}/preferences`)
      .send({ pace: "relaxed", dietary: ["vegetarian"] });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({
      tripId: run.runId,
      pace: "relaxed",
      dietary: ["vegetarian"],
    });

    const reread = await agent.get(`/api/trips/${run.runId}/preferences`);
    expect(reread.body.pace).toBe("relaxed");
  });

  it("answers 404 for a stranger and 400 for bad values", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const stranger = request.agent(app.server);
    const run = await finishedRun(owner);

    expect(
      (await stranger.get(`/api/trips/${run.runId}/preferences`)).status,
    ).toBe(404);
    expect(
      (
        await owner
          .put(`/api/trips/${run.runId}/preferences`)
          .send({ pace: "wild" })
      ).status,
    ).toBe(400);
  });
});

describe("data screen", () => {
  it("exports only the caller's rows", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);
    await agent.post("/api/saved").send({
      id: "place-fontainhas",
      name: "Fontainhas",
      lat: 15.4988,
      lng: 73.8291,
      type: "attraction",
    });
    await agent.put("/api/settings/profile").send({
      ...(await agent.get("/api/settings/profile")).body,
      name: "Asha",
    });

    const exported = await agent.get("/api/data/export");
    expect(exported.status).toBe(200);
    expect(exported.body.profile.name).toBe("Asha");
    expect(exported.body.saved).toHaveLength(1);
    expect(exported.body.trips).toEqual([]);

    const other = request.agent(app.server);
    expect((await other.get("/api/data/export")).body.saved).toEqual([]);
  });

  it("deletes the caller's data and leaves other visitors alone", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);
    const other = request.agent(app.server);
    const place = {
      id: "place-fontainhas",
      name: "Fontainhas",
      lat: 15.4988,
      lng: 73.8291,
      type: "attraction",
    };
    await agent.post("/api/saved").send(place);
    await other.post("/api/saved").send(place);
    await agent.put("/api/settings/profile").send({
      ...(await agent.get("/api/settings/profile")).body,
      name: "Asha",
    });

    expect((await agent.delete("/api/data")).status).toBe(200);
    expect((await agent.get("/api/saved")).body).toEqual([]);
    expect((await agent.get("/api/settings/profile")).body.name).toBe(
      "TripPilot traveler",
    );
    expect((await other.get("/api/saved")).body).toHaveLength(1);
  });
});

describe("contact", () => {
  it("acknowledges a valid message without echoing it", async () => {
    const app = await appFor();
    const response = await request(app.server).post("/api/contact").send({
      name: "Asha Rao",
      email: "asha@example.com",
      topic: "support",
      message: "My saved trip disappeared after I cleared the browser.",
    });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ received: true });
  });

  it("rejects a message with a bad email or short body", async () => {
    const app = await appFor();
    const response = await request(app.server).post("/api/contact").send({
      name: "Asha Rao",
      email: "not-an-email",
      topic: "support",
      message: "short",
    });
    expect(response.status).toBe(400);
    expect(response.body.code).toBe("INVALID_REQUEST");
  });
});

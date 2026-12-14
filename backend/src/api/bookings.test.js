// Tests booking CRUD, role access, and the status lifecycle.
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
  PLANNER_MAX_TOKENS: 8000,
  PLANNER_MAX_CALLS: 5,
  SESSION_SECRET: "bookings-test-secret-value",
};

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-03-01",
  returnDate: "2027-03-05",
  travelers: 1,
  budget: 40000,
};

const booking = {
  type: "stay",
  title: "Fontainhas heritage house",
  date: "2027-03-01",
  cost: 8400,
  currency: "INR",
  status: "planned",
  confirmationCode: "ABC123",
};

async function appFor() {
  const repository = createMemoryRepository();
  const app = await buildApp({
    repository,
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

describe("bookings", () => {
  it("creates, lists, edits and deletes a booking", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const run = await finishedRun(owner);
    const path = `/api/trips/${run.runId}/bookings`;

    const created = await owner.post(path).send(booking);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      title: "Fontainhas heritage house",
      status: "planned",
      cost: 8400,
      source: "manual",
    });
    expect(created.body.confirmationCode).toBe("ABC123");

    const booked = await owner
      .patch(`/api/bookings/${created.body.id}`)
      .send({ status: "booked" });
    expect(booked.body.status).toBe("booked");

    expect((await owner.get(path)).body).toHaveLength(1);

    const removed = await owner.delete(`/api/bookings/${created.body.id}`);
    expect(removed.status).toBe(200);
    expect((await owner.get(path)).body).toHaveLength(0);
  });

  it("rejects an unknown status and hides another visitor's trip", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const stranger = request.agent(app.server);
    const run = await finishedRun(owner);
    const path = `/api/trips/${run.runId}/bookings`;

    const bad = await owner
      .post(path)
      .send({ ...booking, status: "confirmed" });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("INVALID_REQUEST");

    expect((await stranger.get(path)).status).toBe(404);
    expect((await stranger.post(path).send(booking)).status).toBe(404);
  });

  it("lets a viewer read but not write, and an editor write", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const viewer = request.agent(app.server);
    const editor = request.agent(app.server);
    const run = await finishedRun(owner);
    const path = `/api/trips/${run.runId}/bookings`;

    const viewerInvite = await owner
      .post(`/api/trips/${run.runId}/invites`)
      .send({ email: "viewer@example.com", role: "viewer" });
    const editorInvite = await owner
      .post(`/api/trips/${run.runId}/invites`)
      .send({ email: "editor@example.com", role: "editor" });
    await viewer.post(
      `/api/invites/${viewerInvite.body.invitePath.split("/").pop()}/accept`,
    );
    await editor.post(
      `/api/invites/${editorInvite.body.invitePath.split("/").pop()}/accept`,
    );

    expect((await viewer.get(path)).status).toBe(200);
    const viewerWrite = await viewer.post(path).send(booking);
    expect(viewerWrite.status).toBe(403);
    expect(viewerWrite.body.code).toBe("FORBIDDEN");

    const editorWrite = await editor.post(path).send(booking);
    expect(editorWrite.status).toBe(201);
    expect((await viewer.get(path)).body).toHaveLength(1);
  });
});

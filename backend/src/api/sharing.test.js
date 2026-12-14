// Tests sharing: public read-only link, revocation, invites and roles.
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
  SESSION_SECRET: "sharing-test-secret-value",
};

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-05",
  travelers: 1,
  budget: 40000,
};

async function appFor() {
  const repository = createMemoryRepository();
  const app = await buildApp({
    repository,
    config,
    llm: createMockLlm({ script: [{ kind: "grounded" }] }),
  });
  await app.ready();
  return { app, repository };
}

async function finishedRun(agent) {
  const started = await agent.post("/api/trips").send(trip);
  expect(started.status).toBe(202);
  const { runId } = started.body;
  const deadline = Date.now() + 5000;
  for (;;) {
    const response = await agent.get(`/api/trips/${runId}`);
    if (response.body.status !== "running") return response.body;
    if (Date.now() > deadline) throw new Error("run did not finish in time");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe("trip sharing", () => {
  it("serves a read-only public trip until the link is revoked", async () => {
    const { app } = await appFor();
    const owner = request.agent(app.server);
    const run = await finishedRun(owner);

    const share = await owner.post(`/api/trips/${run.runId}/share`);
    expect(share.status).toBe(201);
    expect(share.body.token.length).toBeGreaterThanOrEqual(8);

    // No cookie at all: this is what a private window sends.
    const publicView = await request(app.server).get(
      `/api/share/trips/${share.body.token}`,
    );
    expect(publicView.status).toBe(200);
    expect(publicView.body.destination.city).toBe("Goa");
    expect(publicView.body.itinerary).toBeTruthy();
    const text = JSON.stringify(publicView.body);
    expect(text).not.toContain("confirmationCode");
    expect(text).not.toContain("ownerId");
    expect(text).not.toContain("email");

    const revoked = await owner.post(`/api/trips/${run.runId}/share/revoke`);
    expect(revoked.body.revoked).toBe(1);

    const afterRevoke = await request(app.server).get(
      `/api/share/trips/${share.body.token}`,
    );
    expect(afterRevoke.status).toBe(404);
  });

  it("keeps sharing and revocation with the trip owner", async () => {
    const { app } = await appFor();
    const owner = request.agent(app.server);
    const stranger = request.agent(app.server);
    const run = await finishedRun(owner);
    const share = await owner.post(`/api/trips/${run.runId}/share`);

    const stolen = await stranger.post(`/api/trips/${run.runId}/share/revoke`);
    expect(stolen.status).toBe(404);
    const stillPublic = await request(app.server).get(
      `/api/share/trips/${share.body.token}`,
    );
    expect(stillPublic.status).toBe(200);
    expect((await stranger.get("/api/trips")).body.runs).toHaveLength(0);
  });

  it("invites by email and lets an accepted invitee reach the trip", async () => {
    const { app } = await appFor();
    const owner = request.agent(app.server);
    const friend = request.agent(app.server);
    const run = await finishedRun(owner);

    const viewer = await owner
      .post(`/api/trips/${run.runId}/invites`)
      .send({ email: "friend@example.com", role: "viewer" });
    expect(viewer.status).toBe(201);
    expect(viewer.body.role).toBe("viewer");
    expect(viewer.body.invitePath).toContain("/invite/");

    const editor = await owner
      .post(`/api/trips/${run.runId}/invites`)
      .send({ email: "editor@example.com", role: "editor" });
    expect(editor.body.role).toBe("editor");

    const listed = await owner.get(`/api/trips/${run.runId}/invites`);
    expect(listed.body).toHaveLength(2);

    const promoted = await owner
      .patch(`/api/invites/${viewer.body.id}`)
      .send({ role: "editor" });
    expect(promoted.body.role).toBe("editor");

    const token = viewer.body.invitePath.split("/").pop();
    const accepted = await friend.post(`/api/invites/${token}/accept`);
    expect(accepted.body).toMatchObject({
      tripId: run.runId,
      role: "editor",
      status: "accepted",
    });
    const trips = await friend.get("/api/trips");
    expect(trips.body.runs.map((entry) => entry.runId)).toContain(run.runId);

    const removed = await owner.delete(`/api/invites/${viewer.body.id}`);
    expect(removed.status).toBe(200);
    expect(
      (await owner.get(`/api/trips/${run.runId}/invites`)).body,
    ).toHaveLength(1);
  });

  it("rejects an invalid invite and an unknown token", async () => {
    const { app } = await appFor();
    const owner = request.agent(app.server);
    const run = await finishedRun(owner);

    const bad = await owner
      .post(`/api/trips/${run.runId}/invites`)
      .send({ email: "not-an-email", role: "viewer" });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("INVALID_REQUEST");

    expect(
      (await request(app.server).get("/api/share/trips/does-not-exist")).status,
    ).toBe(404);
  });

  it("applies accepted roles to trip details and planning actions", async () => {
    const { app } = await appFor();
    const owner = request.agent(app.server);
    const viewer = request.agent(app.server);
    const run = await finishedRun(owner);
    const tripPath = `/api/trips/${run.runId}`;
    const invited = await owner
      .post(`${tripPath}/invites`)
      .send({ email: "viewer@example.com", role: "viewer" })
      .expect(201);

    await viewer.get(tripPath).expect(404);
    const token = invited.body.invitePath.split("/").pop();
    await viewer.post(`/api/invites/${token}/accept`).expect(200);
    await viewer.get(tripPath).expect(200);
    await viewer.get(`${tripPath}/stages`).expect(200);
    await viewer.get(`${tripPath}/events`).expect(200);
    await viewer.post(`${tripPath}/resume`).expect(403);
  });
});

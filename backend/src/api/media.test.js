// Tests uploads: whitelist, size cap, ownership and download.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { MAX_MEDIA_BYTES } from "@trippilot/shared/schemas";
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
  SESSION_SECRET: "media-test-secret-value",
};

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-04-01",
  returnDate: "2027-04-04",
  travelers: 1,
  budget: 40000,
};

// A tiny buffer with a real PNG signature.
const png = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01,
]);

const roots = [];

afterEach(async () => {
  while (roots.length) await rm(roots.pop(), { recursive: true, force: true });
});

async function appFor() {
  const root = await mkdtemp(join(tmpdir(), "trippilot-media-"));
  roots.push(root);
  const repository = createMemoryRepository();
  const app = await buildApp({
    repository,
    config: { ...config, MEDIA_ROOT: root },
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

describe("trip media", () => {
  it("stores an upload, lists it, serves it and deletes it", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const stranger = request.agent(app.server);
    const run = await finishedRun(owner);
    const path = `/api/trips/${run.runId}/media`;

    const uploaded = await owner
      .post(path)
      .attach("file", png, { filename: "beach.png", contentType: "image/png" });
    expect(uploaded.status).toBe(201);
    expect(uploaded.body).toMatchObject({
      tripId: run.runId,
      name: "beach.png",
      type: "image/png",
      size: png.length,
    });
    expect(uploaded.body.filePath).toContain("/api/media/");

    expect((await owner.get(path)).body).toHaveLength(1);
    expect((await stranger.get(path)).status).toBe(404);

    const file = await owner.get(uploaded.body.filePath);
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toBe("image/png");
    expect(file.body.length).toBe(png.length);

    expect((await owner.delete(`/api/media/${uploaded.body.id}`)).status).toBe(
      200,
    );
    expect((await owner.get(path)).body).toHaveLength(0);
  });

  it("rejects a file type that is not on the list", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const run = await finishedRun(owner);
    const path = `/api/trips/${run.runId}/media`;

    const text = await owner
      .post(path)
      .attach("file", Buffer.from("just some notes"), {
        filename: "notes.txt",
        contentType: "text/plain",
      });
    expect(text.status).toBe(415);
    expect(text.body.code).toBe("UNSUPPORTED_MEDIA_TYPE");

    const disguised = await owner
      .post(path)
      .attach("file", Buffer.from("this is not a png at all"), {
        filename: "fake.png",
        contentType: "image/png",
      });
    expect(disguised.status).toBe(415);
    expect(disguised.body.userMessage).toContain("contents");
  });

  it("rejects a file over 5 MB", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const run = await finishedRun(owner);

    const big = Buffer.concat([png, Buffer.alloc(MAX_MEDIA_BYTES)]);
    const response = await owner
      .post(`/api/trips/${run.runId}/media`)
      .attach("file", big, { filename: "big.png", contentType: "image/png" });
    expect(response.status).toBe(413);
  });

  it("lets a viewer read uploads but not add them", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const viewer = request.agent(app.server);
    const run = await finishedRun(owner);
    const path = `/api/trips/${run.runId}/media`;

    const invite = await owner
      .post(`/api/trips/${run.runId}/invites`)
      .send({ email: "friend@example.com", role: "viewer" });
    await viewer.post(
      `/api/invites/${invite.body.invitePath.split("/").pop()}/accept`,
    );

    expect((await viewer.get(path)).status).toBe(200);
    const write = await viewer
      .post(path)
      .attach("file", png, { filename: "photo.png", contentType: "image/png" });
    expect(write.status).toBe(403);
  });
});

// Tests that a sample receipt becomes a booking only after a person confirms.
import { afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createMockLlm } from "../llm/llm.js";
import { sampleReceipt } from "../receipts/sample.js";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";

const config = {
  WEB_ORIGIN: "http://localhost:5173",
  API_RATE_LIMIT_MAX: 1000,
  DEMO_MODE: true,
  LLM_MODEL: "gemini-2.5-flash",
  PLANNER_MAX_TOKENS: 8000,
  PLANNER_MAX_CALLS: 5,
  SESSION_SECRET: "receipt-test-secret-value",
};

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-04-01",
  returnDate: "2027-04-04",
  travelers: 1,
  budget: 40000,
};

const png = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01,
]);

const apps = [];
afterEach(async () => {
  while (apps.length) await apps.pop().close();
});

async function appFor() {
  const repository = createMemoryRepository();
  const app = await buildApp({
    repository,
    config,
    llm: createMockLlm({ script: [{ kind: "grounded" }] }),
  });
  await app.ready();
  apps.push(app);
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

describe("receipt extraction", () => {
  it("turns a sample receipt into a confirmed booking", async () => {
    const app = await appFor();
    const owner = request.agent(app.server);
    const run = await finishedRun(owner);

    const extracted = await owner
      .post("/api/receipts/extract")
      .attach("file", png, {
        filename: "receipt.png",
        contentType: "image/png",
      });
    expect(extracted.status).toBe(200);
    expect(extracted.body).toMatchObject(sampleReceipt);
    expect(extracted.body.complete).toBe(true);

    const saved = await owner.post(`/api/trips/${run.runId}/bookings`).send({
      type: "stay",
      title: extracted.body.provider,
      date: extracted.body.date,
      cost: extracted.body.amount,
      currency: extracted.body.currency,
      status: "booked",
      source: "receipt",
      confirmationCode: extracted.body.confirmationCode,
    });
    expect(saved.status).toBe(201);
    expect(saved.body).toMatchObject({ status: "booked", source: "receipt" });

    const listed = await owner.get(`/api/trips/${run.runId}/bookings`);
    expect(listed.body.map((booking) => booking.id)).toEqual([saved.body.id]);

    // Nothing was stored as a trip file and no media record was created.
    expect((await owner.get(`/api/trips/${run.runId}/media`)).body).toEqual([]);
  });

  it("rejects a receipt that is not an image or a PDF", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);
    const response = await agent
      .post("/api/receipts/extract")
      .attach("file", Buffer.from("not a receipt"), {
        filename: "notes.txt",
        contentType: "text/plain",
      });
    expect(response.status).toBe(415);
    expect(response.body.code).toBe("UNSUPPORTED_MEDIA_TYPE");
  });

  it("rejects a file whose contents are not the type it claims", async () => {
    const app = await appFor();
    const agent = request.agent(app.server);
    const response = await agent
      .post("/api/receipts/extract")
      .attach("file", Buffer.from("plain text pretending"), {
        filename: "receipt.png",
        contentType: "image/png",
      });
    expect(response.status).toBe(415);
  });
});

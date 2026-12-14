// Exercises independent agents and conversational context through Fastify.
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  assistantReplySchema,
  researchResultSchema,
} from "@trippilot/shared/schemas";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";

let app;
const now = () => Date.parse("2026-12-14T12:00:00Z");
beforeAll(async () => {
  app = await buildApp({
    repository: createMemoryRepository(),
    config: {
      DEMO_MODE: true,
      WEB_ORIGIN: "http://localhost:5173",
      API_RATE_LIMIT_MAX: 100,
    },
    clock: now,
  });
  await app.ready();
});
afterAll(async () => app?.close());

const ask = async (message, context) => {
  const response = await app.inject({
    method: "POST",
    url: "/api/assistant",
    payload: { message, context },
  });
  expect(response.statusCode).toBe(200);
  return assistantReplySchema.parse(response.json());
};

it("asks for a city and remembers it for a different agent on a follow-up", async () => {
  const question = await ask("Find restaurants");
  expect(question.message).toMatch(/Which city/);
  const food = await ask("Jaipur, Rajasthan, India", question.context);
  expect(food.result.kind).toBe("food");
  expect(food.result.location.displayName).toMatch(/Jaipur/);
  const weather = await ask("What about the weather tomorrow?", food.context);
  expect(weather.result.kind).toBe("weather");
  expect(weather.result.data.source).toBe("fixtures");
  expect(weather.result.data.days.map(({ date }) => date)).toEqual([
    "2026-12-15",
  ]);
});

it("answers attractions directly and requests dates before running lodging", async () => {
  const attractions = await ask("Things to do in Jaipur, Rajasthan, India");
  expect(attractions.result.data.places.length).toBeGreaterThan(0);
  const stays = await ask("Find hotels", attractions.context);
  expect(stays.result).toBeUndefined();
  expect(stays.message).toMatch(/checkout dates/);
  const priced = await ask(
    "2026-12-16 to 2026-12-19 for 2 guests",
    stays.context,
  );
  expect(priced.result.kind).toBe("stay");
  expect(priced.result.data.nights).toBe(3);
  expect(priced.result.data.stays.every(({ estimated }) => estimated)).toBe(
    true,
  );
});

it("validates independent research and returns a clear failed lookup", async () => {
  const post = (payload) =>
    app.inject({ method: "POST", url: "/api/research", payload });
  const result = await post({
    kind: "attractions",
    destination: { city: "Goa" },
  });
  expect(result.statusCode).toBe(200);
  expect(
    researchResultSchema.parse(result.json()).data.places.length,
  ).toBeGreaterThan(0);
  const unknown = await post({
    kind: "attractions",
    destination: { city: "Atlantis" },
  });
  expect(unknown.statusCode).toBe(422);
  const invalid = await post({
    kind: "weather",
    destination: { city: "Goa" },
    startDate: "2026-12-24",
    endDate: "2026-12-23",
  });
  expect(invalid.statusCode).toBe(400);
});

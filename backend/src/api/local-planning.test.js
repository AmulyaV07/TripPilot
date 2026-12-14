// Exercises the local planner through Fastify, LangGraph and the real SSE shape.
import {
  finalPlanSchema,
  runStreamEventSchema,
} from "@trippilot/shared/schemas";
import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { loadConfig } from "../config.js";
import { createOllamaLlm } from "../llm/ollama-llm.js";
import { createLiveToolset } from "../tools/index.js";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";

const date = (offset) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const trip = {
  origin: { city: "New Delhi" },
  destination: { city: "Jaipur" },
  departureDate: date(3),
  returnDate: date(6),
  travelers: 2,
  budget: 60_000,
  preferredModes: ["train"],
};
const dates = [date(3), date(4), date(5), date(6)];
const config = loadConfig({
  DEMO_MODE: "0",
  LLM_PROVIDER: "ollama",
  HTTP_RETRIES: "0",
});

async function runCase({
  weatherFetch,
  modelFetch,
  inspectRunning,
  tripInput = trip,
  liveConfig = config,
}) {
  const tools = createLiveToolset({
    config: liveConfig,
    fetchImpl(raw) {
      const url = new URL(raw);
      if (url.pathname === "/w/api.php")
        return Promise.resolve(Response.json({}));
      if (
        url.pathname === "/v1/search" &&
        url.searchParams.get("name") === "New Delhi"
      ) {
        return Promise.resolve(
          found(locality("New Delhi", "Delhi", "India", 28.6139, 77.209)),
        );
      }
      return weatherFetch(raw);
    },
  });
  const app = await buildApp({
    config,
    tools,
    llm: createOllamaLlm({ model: config.LLM_MODEL, fetchImpl: modelFetch }),
    repository: createMemoryRepository(),
  });
  try {
    await app.listen({ host: "127.0.0.1", port: 0 });
    const origin = `http://127.0.0.1:${app.server.address().port}`;
    const viewer = request.agent(app.server);
    await request(app.server)
      .post("/api/trips")
      .send({ ...trip, travelers: 0 })
      .expect(400);
    const created = await viewer.post("/api/trips").send(tripInput).expect(202);
    const id = created.body.runId;
    const path = `/api/trips/${id}`;
    await request(app.server).get(path).expect(404);
    const headers = { cookie: created.headers["set-cookie"][0].split(";")[0] };
    const response = await fetch(origin + path + "/events", {
      headers,
      signal: AbortSignal.timeout(4000),
    });
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let stream = "";
    if (inspectRunning) {
      while (!stream.includes('"stage":"planner"')) {
        const part = await reader.read();
        if (part.done) throw new Error("Planner never started");
        stream += decoder.decode(part.value, { stream: true });
      }
      expect(stream).toContain('"stage":"validate-request"');
      expect(stream).not.toContain('"type":"done"');
      inspectRunning();
    }
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      stream += decoder.decode(value, { stream: true });
    }
    const events = stream
      .split("\n")
      .filter((line) => line.startsWith("data: "))
      .map((line) => runStreamEventSchema.parse(JSON.parse(line.slice(6))));
    const { body } = await viewer.get(path).expect(200);
    const { body: trace } = await viewer.get(path + "/stages").expect(200);
    if (inspectRunning) {
      const { body: workspace } = await viewer
        .get(path + "/stages?view=workspace")
        .expect(200);
      expect(workspace.stages.map(({ stage }) => stage)).toEqual(
        trace.stages.map(({ stage }) => stage),
      );
      expect(workspace.stages.filter(({ data }) => data)).toEqual([
        expect.objectContaining({
          data: trace.stages.findLast(({ data }) => data).data,
        }),
      ]);
      expect(JSON.stringify(workspace).length).toBeLessThan(
        JSON.stringify(trace).length,
      );
    }
    return { run: body, stages: trace.stages, events };
  } finally {
    inspectRunning?.();
    await app.close();
  }
}

function scheduleResponse(options) {
  const payload = JSON.parse(options.body);
  expect(payload.model).toBe("qwen2.5:3b");
  expect(payload.format.properties.days).toBeDefined();
  expect(payload.options).toMatchObject({ num_ctx: 2048, num_predict: 96 });
  const { stops, wetDays, ...rest } = JSON.parse(payload.messages[1].content);
  expect(wetDays).toEqual([]);
  expect(rest).toEqual({});
  expect(JSON.stringify(stops)).not.toContain("attr-jpr");
  const days = stops.map((_, i) => [2, 3, 2, 3, 4][i]);
  return Response.json({
    message: { content: JSON.stringify({ days }) },
    load_duration: 150_000_000,
    prompt_eval_duration: 200_000_000,
    eval_duration: 50_000_000,
    eval_count: 75,
    prompt_eval_count: 300,
  });
}

describe("local Jaipur planning", () => {
  it("streams the real running and persisted stages before delivering a checked plan", async () => {
    const model = Promise.withResolvers();
    const modelFetch = vi.fn(async (_url, options) => {
      await model.promise;
      return scheduleResponse(options);
    });
    const weatherFetch = vi.fn(async (raw) => {
      const url = new URL(raw);
      if (url.pathname === "/v1/search") {
        expect(url.searchParams.get("name")).toBe("Jaipur");
        return found(
          {
            ...locality("Jaipur", "Rajasthan", "India", 26.91546, 75.81898),
            population: 3_000_000,
          },
          locality("Jaipur", "West Bengal", "India", 23.47, 86.13),
        );
      }
      return Response.json({
        daily: {
          time: dates,
          temperature_2m_min: [15, 15, 15, 15],
          temperature_2m_max: [26, 26, 26, 26],
          precipitation_sum: [0, 0, 0, 0],
          weather_code: [0, 0, 0, 0],
        },
      });
    });
    const { run, stages, events } = await runCase({
      weatherFetch,
      modelFetch,
      inspectRunning: model.resolve,
    });
    const plan = finalPlanSchema.parse(run.result.final);
    expect(run.status).toBe("complete");
    expect(plan.sources).toMatchObject({
      planner: "Ollama (qwen2.5:3b)",
      weather: "open-meteo",
      attractions: "Curated local catalogue",
    });
    expect(plan.itinerary.days.map(({ date }) => date)).toEqual(dates);
    expect(plan.itinerary.days[1].items.map(({ title }) => title)).toContain(
      "Visit Hawa Mahal",
    );
    expect(plan.breakdown.total).toBeLessThan(trip.budget);
    expect(stages.map(({ stage }) => stage)).toEqual(
      expect.arrayContaining([
        "resolve-places",
        "weather",
        "attractions",
        "transport",
        "stay",
        "planner",
        "critic",
        "finalize-success",
      ]),
    );
    expect(
      events.filter(
        ({ type, stage }) => type === "stage.started" && stage === "planner",
      ),
    ).toHaveLength(1);
    expect(events.at(-1)).toMatchObject({ type: "done", status: "complete" });
    expect(
      stages.find(({ stage }) => stage === "planner").data.planner.trace,
    ).toMatchObject({
      promptVersion: "local-scheduling.v3",
      llmCalls: 1,
      modelTiming: {
        loadMs: 150,
        prefillMs: 200,
        decodeMs: 50,
        inputTokens: 300,
        outputTokens: 75,
      },
    });
    expect(modelFetch).toHaveBeenCalledTimes(1);
    expect(weatherFetch).toHaveBeenCalledTimes(2);
    const weatherURL = new URL(weatherFetch.mock.calls[1][0]);
    const destination = stages.find(({ stage }) => stage === "resolve-places")
      .data.destination;
    expect(destination).toMatchObject({
      displayName: "Jaipur, Rajasthan, India",
      source: "open-meteo geocoding",
      lat: 26.91546,
      lng: 75.81898,
    });
    expect(Number(weatherURL.searchParams.get("latitude"))).toBe(
      destination.lat,
    );
    expect(Number(weatherURL.searchParams.get("longitude"))).toBe(
      destination.lng,
    );
  });

  it("moves only the overflow when the model puts too many stops on one day", async () => {
    const modelFetch = vi.fn(async () =>
      Response.json({ message: { content: '{"days":[1,1,1,1,1]}' } }),
    );
    const { run, stages } = await runCase({
      weatherFetch: async () => new Response(null, { status: 503 }),
      modelFetch,
    });
    const plan = finalPlanSchema.parse(run.result.final);
    expect(plan.sources.planner).toMatch(/^Ollama .*rebalanced by rules$/);
    expect(plan.plannerFallback).toBeUndefined();
    expect(plan.itinerary.days).toHaveLength(4);
    expect(stages.find(({ stage }) => stage === "critic").status).toBe("ok");
    expect(modelFetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      () =>
        Response.json({ daily: { time: dates, temperature_2m_min: [null] } }),
      "Malformed provider payload",
    ],
    [() => new Response(null, { status: 503 }), "Provider outage"],
  ])(
    "finishes a labeled partial run when weather and the model fail (%s)",
    async (weatherReply) => {
      const { run, stages, events } = await runCase({
        weatherFetch: async () => weatherReply(),
        modelFetch: async () => new Response(null, { status: 503 }),
      });
      const plan = finalPlanSchema.parse(run.result.final);
      expect(run.status).toBe("partial");
      expect(plan.sources).toMatchObject({
        weather: "Unavailable",
        planner: "Deterministic itinerary",
        accommodation:
          "Hotels listed on Wikivoyage · nightly rates are estimates",
      });
      expect(plan.missing).toEqual(["weather"]);
      expect(plan.plannerFallback).toContain("Ollama");
      expect(plan.itinerary.days).toHaveLength(4);
      expect(stages.find(({ stage }) => stage === "critic").status).toBe("ok");
      expect(events.at(-1)).toMatchObject({ type: "done", status: "partial" });
    },
  );
});

const locality = (name, state, country, latitude, longitude) => ({
  name,
  admin1: state,
  country,
  latitude,
  longitude,
});
const found = (...results) => Response.json({ results });
const label = ({ name, admin1, country }) => [name, admin1, country].join(", ");

describe("trip geocoding", () => {
  const springfields = [
    locality("Springfield", "Illinois", "United States", 39.8, -89.6),
    locality("Springfield", "Massachusetts", "United States", 42.1, -72.6),
    locality("Springfield", "Queensland", "Australia", -27.7, 152.9),
  ];

  it("returns location names without coordinates and stops before weather when a name is ambiguous", async () => {
    const provider = vi.fn(async () => found(...springfields));
    const model = vi.fn();
    const { run, events } = await runCase({
      tripInput: {
        ...trip,
        destination: { city: "Springfield", country: "United States" },
      },
      weatherFetch: provider,
      modelFetch: model,
    });
    const location = {
      field: "destination",
      choices: springfields.slice(0, 2).map(label),
    };
    expect(run.failure).toMatchObject({ code: "AMBIGUOUS_LOCATION", location });
    expect(events.at(-1).failure.location).toEqual(location);
    expect(
      events.some(
        ({ stage }) => stage === "weather" || stage === "attractions",
      ),
    ).toBe(false);
    expect(provider).toHaveBeenCalledTimes(1);
    expect(model).not.toHaveBeenCalled();
  });

  it("uses the chosen state and country to send a different city's coordinates to both research tools", async () => {
    const amer = locality("Amer", "Rajasthan", "India", 26.985, 75.854);
    const calls = [];
    const { run, stages } = await runCase({
      tripInput: {
        ...trip,
        origin: { city: "New Delhi, Delhi, India" },
        destination: { city: label(amer) },
      },
      liveConfig: { ...config, OPENTRIPMAP_KEY: "fixture-only" },
      weatherFetch: async (raw) => {
        const url = new URL(raw);
        calls.push(url);
        if (url.pathname === "/v1/search") {
          expect(url.searchParams.get("name")).toBe("Amer");
          return found(locality("Amer", "Catalonia", "Spain", 42, 2.6), amer);
        }
        if (url.pathname.endsWith("/radius")) {
          return Response.json({
            features: [
              {
                properties: {
                  xid: "amer-stepwell",
                  name: "Panna Meena ka Kund",
                  rate: 3,
                },
                geometry: { coordinates: [75.854, 26.985] },
              },
            ],
          });
        }
        return Response.json({
          daily: {
            time: dates,
            temperature_2m_min: [15, 15, 15, 15],
            temperature_2m_max: [26, 26, 26, 26],
            precipitation_sum: [0, 0, 0, 0],
            weather_code: [0, 0, 0, 0],
          },
        });
      },
      modelFetch: async (_url, options) => scheduleResponse(options),
    });
    const place = stages.find(({ stage }) => stage === "resolve-places").data
      .destination;
    expect(place).toMatchObject({
      name: "Amer",
      lat: 26.985,
      lng: 75.854,
      source: "open-meteo geocoding",
    });
    const weather = calls.find(({ pathname }) =>
      pathname.endsWith("/forecast"),
    );
    const attractions = calls.find(({ pathname }) =>
      pathname.endsWith("/radius"),
    );
    expect([
      weather.searchParams.get("latitude"),
      weather.searchParams.get("longitude"),
    ]).toEqual([String(amer.latitude), String(amer.longitude)]);
    expect([
      attractions.searchParams.get("lat"),
      attractions.searchParams.get("lon"),
    ]).toEqual([String(amer.latitude), String(amer.longitude)]);
    const plan = finalPlanSchema.parse(run.result.final);
    const visits = plan.itinerary.days.flatMap(({ items }) =>
      items.map(({ title }) => title),
    );
    expect(visits).toContain("Visit Panna Meena ka Kund");
    expect(visits).not.toContain("Visit Hawa Mahal");
  });

  it.each([
    [200, "UNKNOWN_ENTITY"],
    [503, "GEOCODING_UNAVAILABLE"],
  ])(
    "stops gracefully when location lookup returns HTTP %i",
    async (status, code) => {
      const provider = vi.fn(async () => Response.json({}, { status }));
      const { run, stages } = await runCase({
        tripInput: { ...trip, destination: { city: "Unknown town" } },
        weatherFetch: provider,
        modelFetch: vi.fn(),
      });
      expect(run.failure).toMatchObject({
        code,
        location: { field: "destination", choices: [] },
      });
      expect(stages.at(-1).stage).toBe("resolve-places");
      expect(provider).toHaveBeenCalledTimes(1);
    },
  );
});

import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../api/app.js";
import { createMemoryRepository } from "../api/repository.js";
import { createLiveToolset } from "../tools/index.js";
import { dateInTimezone, eachDate } from "../tools/dates.js";
import { createWatchScheduler, repeatJobOptions } from "./scheduler.js";

const fixedNow = "2026-12-13T06:00:00.000Z";
const rainWatch = (
  city = "Jaipur, Rajasthan, India",
  startDate = "2026-12-14",
  endDate = startDate,
) => ({
  kind: "weather-alert",
  schedule: "daily",
  target: { type: "weather-alert", place: { city }, startDate, endDate },
});

const placesWatch = {
  kind: "new-places",
  target: { type: "new-places", place: { city: "Jaipur" } },
};

const flightWatch = {
  kind: "flight-price",
  target: {
    type: "flight-price",
    origin: { city: "Delhi" },
    destination: { city: "Jaipur" },
    date: "2026-12-14",
  },
};

const cleanup = [];
afterEach(async () => {
  while (cleanup.length) await cleanup.pop()();
});

async function setup({ overrides = {}, provider } = {}) {
  let now = Date.parse(fixedNow);
  const clock = () => now;
  const advance = (minutes) => {
    now += minutes * 60_000;
  };
  const config = {
    WEB_ORIGIN: "http://localhost:5173",
    API_RATE_LIMIT_MAX: 1000,
    DEMO_MODE: false,
    LLM_PROVIDER: "ollama",
    LLM_MODEL: "qwen2.5:3b",
    SESSION_SECRET: "watch-test-secret-value",
    WATCH_RAIN_MM_THRESHOLD: 2,
    WEATHER_BASE_URL: "https://weather.test",
    GEOCODING_BASE_URL: "https://geocode.test",
    HTTP_RETRIES: 0,
    TOOL_CACHE_TTL_MS: 5 * 60_000,
    ...overrides,
  };
  const repository = createMemoryRepository({ clock });
  const state = { rainfall: 0 };
  const forecast = vi.fn(async (url) => {
    if (provider) return provider(url, clock);
    const timezone = "Asia/Kolkata";
    const time = eachDate(
      dateInTimezone(now, timezone),
      dateInTimezone(now + 15 * 86_400_000, timezone),
    );
    return Response.json({
      timezone,
      daily_units: { precipitation_sum: "mm" },
      daily: {
        time,
        temperature_2m_min: time.map(() => 16),
        temperature_2m_max: time.map(() => 26),
        precipitation_sum: time.map((date) =>
          date === "2026-12-16"
            ? state.rainfall
            : state.missingDays?.includes(date)
              ? null
              : 0,
        ),
        weather_code: time.map(() => 0),
      },
    });
  });
  const tools = createLiveToolset({
    config,
    now: clock,
    fetchImpl: async (url) => {
      if (new URL(url).hostname === "weather.test")
        return forecast(new URL(url));
      return Response.json({});
    },
  });
  const app = await buildApp({ repository, config, clock, tools });
  cleanup.push(() => app.close());
  await app.ready();
  return {
    app,
    repository,
    tools,
    owner: request.agent(app.server),
    advance,
    forecast,
    state,
  };
}

describe("watch agents", () => {
  it("resolves named Jaipur and Goa independently, and surfaces ambiguous and unknown cities", async () => {
    const { app, tools, owner } = await setup();
    const geocode = tools.geocode.run;
    tools.geocode.run = (input) =>
      input.city === "Springfield" ? { matches: [{}, {}] } : geocode(input);
    const jaipur = await owner
      .post("/api/watches")
      .send(rainWatch())
      .expect(201);
    const goa = await owner
      .post("/api/watches")
      .send(rainWatch("Goa, India"))
      .expect(201);
    expect(jaipur.body.target).toMatchObject({
      placeName: "Jaipur, Rajasthan, India",
      locationSource: "local city catalogue",
    });
    expect(jaipur.body.target.lat).not.toBe(goa.body.target.lat);
    expect(
      (await owner.post("/api/watches").send(rainWatch("Atlantis")).expect(422))
        .body.code,
    ).toBe("WATCH_PLACE_NOT_FOUND");
    expect(
      (
        await owner
          .post("/api/watches")
          .send(rainWatch("Springfield"))
          .expect(409)
      ).body.code,
    ).toBe("WATCH_PLACE_AMBIGUOUS");
    expect((await app.watchService.tick()).checked).toBe(2);
  });

  it.each([flightWatch, placesWatch])(
    "rejects unsupported $kind watches and leaves old ones inert",
    async (input) => {
      const { app, owner, repository, forecast } = await setup();
      expect(
        (await owner.post("/api/watches").send(input).expect(422)).body.code,
      ).toBe("WATCH_UNSUPPORTED");
      const legacy = await repository.createWatch("legacy", {
        ...input,
        label: "Stored watch",
        schedule: "daily",
        target:
          input.kind === "new-places"
            ? { type: "new-places", lat: 26, lng: 75 }
            : input.target,
      });
      expect(legacy).toMatchObject({
        status: "unsupported",
        active: false,
        nextCheckAt: null,
      });
      expect((await app.watchService.tick()).checked).toBe(0);
      expect(forecast).not.toHaveBeenCalled();
    },
  );

  it("records a dry scan at the threshold and one update per wet date across polls, with unread state", async () => {
    const { app, owner, state, advance, forecast } = await setup();
    const { body: watch } = await owner
      .post("/api/watches")
      .send(rainWatch("Jaipur, Rajasthan, India", "2026-12-16"))
      .expect(201);
    expect(watch.nextCheckAt).toBe(fixedNow);
    expect(forecast).not.toHaveBeenCalled();
    state.rainfall = 2;
    expect(await app.watchService.tick()).toMatchObject({
      checked: 1,
      created: 0,
    });
    const checks = `/api/watches/${watch.id}/checks`;
    expect((await owner.get(checks).expect(200)).body[0]).toMatchObject({
      outcome: "clear",
      checkedAt: fixedNow,
      fetchedAt: fixedNow,
      source: "open-meteo",
      forecastStart: "2026-12-13",
      forecastEnd: "2026-12-28",
    });
    expect(forecast.mock.calls[0][0].searchParams.get("forecast_days")).toBe(
      "16",
    );
    expect(forecast.mock.calls[0][0].searchParams.get("latitude")).toBe(
      String(watch.target.lat),
    );
    expect((await app.watchService.tick()).checked).toBe(0);

    advance(24 * 60);
    state.rainfall = 6.4;
    expect(await app.watchService.tick()).toMatchObject({
      checked: 1,
      created: 1,
    });
    advance(24 * 60);
    state.rainfall = 8;
    expect(await app.watchService.tick()).toMatchObject({
      checked: 1,
      created: 0,
    });
    const {
      body: [alert],
    } = await owner.get("/api/updates?unread=1").expect(200);
    expect(alert.data).toMatchObject({
      date: "2026-12-16",
      precipitationMm: 6.4,
      thresholdMm: 2,
      source: "open-meteo",
    });
    expect((await owner.get("/api/updates/unread-count")).body.count).toBe(1);
    await owner.post(`/api/updates/${alert.id}/read`).expect(200);
    expect((await owner.get("/api/updates/unread-count")).body.count).toBe(0);
  });

  it("records actual coverage when Open-Meteo returns null for a trailing day", async () => {
    const { app, owner, state } = await setup();
    state.missingDays = ["2026-12-28"];
    const { body: watch } = await owner
      .post("/api/watches")
      .send(rainWatch("Jaipur", "2026-12-28"));
    expect(await app.watchService.tick()).toMatchObject({
      checked: 1,
      created: 0,
    });
    expect(
      (await owner.get(`/api/watches/${watch.id}/checks`)).body[0],
    ).toMatchObject({
      outcome: "waiting",
      forecastEnd: "2026-12-27",
    });
  });

  it("shares fresh forecasts by location without changing the cached retrieval timestamp", async () => {
    const { app, owner, advance, forecast } = await setup();
    const { body: first } = await owner.post("/api/watches").send(rainWatch());
    await app.watchService.tick();
    advance(2);
    const { body: second } = await owner.post("/api/watches").send(rainWatch());
    await app.watchService.tick();
    expect(forecast).toHaveBeenCalledTimes(1);
    expect(
      (await owner.get(`/api/watches/${second.id}/checks`)).body[0],
    ).toMatchObject({
      outcome: "clear",
      source: "open-meteo (cached)",
      fetchedAt: fixedNow,
      checkedAt: "2026-12-13T06:02:00.000Z",
    });
    expect(first.id).not.toBe(second.id);
  });

  it.each(["outage", "invalid", "fixture", "stale"])(
    "records %s failures and never alerts",
    async (problem) => {
      const setupOptions =
        problem === "outage" || problem === "invalid"
          ? {
              provider() {
                if (problem === "outage") throw new Error("network failed");
                return Response.json({ daily: { precipitation_sum: [999] } });
              },
            }
          : {};
      const { app, owner, advance, tools } = await setup(setupOptions);
      if (problem === "fixture" || problem === "stale") {
        const fetch = tools.weather.forecast;
        tools.weather.forecast = async (input) => ({
          ...(await fetch(input)),
          ...(problem === "fixture"
            ? { source: "fixtures" }
            : { fetchedAt: "2026-12-13T04:00:00.000Z" }),
        });
      }
      const { body: watch } = await owner
        .post("/api/watches")
        .send(rainWatch())
        .expect(201);
      expect(await app.watchService.tick()).toMatchObject({
        checked: 1,
        created: 0,
      });
      const checks = `/api/watches/${watch.id}/checks`;
      expect((await owner.get(checks)).body[0]).toMatchObject({
        outcome: "error",
        checkedAt: fixedNow,
      });
      expect((await owner.get("/api/watches")).body[0].nextCheckAt).toBe(
        "2026-12-13T06:15:00.000Z",
      );
      expect((await app.watchService.tick()).checked).toBe(0);
      advance(15);
      expect((await app.watchService.tick()).checked).toBe(1);
      expect((await owner.get("/api/updates")).body).toEqual([]);
    },
  );

  it("separates unforecastable future dates from expired dates and protects ownership", async () => {
    const { app, owner } = await setup();
    const { body: future } = await owner
      .post("/api/watches")
      .send(rainWatch("Jaipur", "2026-12-29"));
    const { body: past } = await owner
      .post("/api/watches")
      .send(rainWatch("Jaipur", "2026-12-12"));
    await app.watchService.tick();
    expect(
      (await owner.get(`/api/watches/${future.id}/checks`)).body[0].outcome,
    ).toBe("waiting");
    expect(
      (await owner.get(`/api/watches/${past.id}/checks`)).body[0].outcome,
    ).toBe("expired");
    expect(
      (await owner.get("/api/watches")).body.find(
        (watch) => watch.id === past.id,
      ),
    ).toMatchObject({ status: "expired", nextCheckAt: null });
    await owner
      .patch(`/api/watches/${past.id}`)
      .send({ status: "active" })
      .expect(409);
    await request(app.server)
      .get(`/api/watches/${future.id}/checks`)
      .expect(404);
    await request(app.server)
      .get(`/api/watches/${future.id}/results`)
      .expect(404);
    expect((await owner.get("/api/updates")).body).toEqual([]);
  });

  it("pauses, resumes and deletes with an active-watch cap", async () => {
    const { app, owner } = await setup({ overrides: { WATCH_MAX_ACTIVE: 1 } });
    const { body: watch } = await owner
      .post("/api/watches")
      .send(rainWatch())
      .expect(201);
    await owner.post("/api/watches").send(rainWatch()).expect(409);
    const path = `/api/watches/${watch.id}`;
    await owner.patch(path).send({ status: "paused" }).expect(200);
    expect((await app.watchService.tick()).checked).toBe(0);
    await owner.patch(path).send({ status: "active" }).expect(200);
    expect((await app.watchService.tick()).checked).toBe(1);
    await owner.delete(path).expect(200);
    await owner.get(`${path}/checks`).expect(404);
  });

  it("claims a due watch once under concurrent ticks", async () => {
    const { app, owner, forecast } = await setup();
    await owner.post("/api/watches").send(rainWatch()).expect(201);
    const results = await Promise.all([
      app.watchService.tick(),
      app.watchService.tick(),
    ]);
    expect(results.reduce((total, result) => total + result.checked, 0)).toBe(
      1,
    );
    expect(forecast).toHaveBeenCalledTimes(1);
  });

  it("reclaims an interrupted scan and keeps memory local to one repository", async () => {
    const { app, owner, repository, advance } = await setup();
    const { body: watch } = await owner
      .post("/api/watches")
      .send(rainWatch())
      .expect(201);
    const [due] = await repository.listActiveWatches();
    expect(await createMemoryRepository().listActiveWatches()).toEqual([]);
    expect(await repository.claimWatch(due, fixedNow)).toBe(true);
    expect((await app.watchService.tick()).checked).toBe(0);
    advance(2);
    expect((await app.watchService.tick()).checked).toBe(1);
    expect(
      (await owner.get(`/api/watches/${watch.id}/checks`)).body,
    ).toHaveLength(1);
  });

  it("enforces its daily scan budget", async () => {
    const { app, owner } = await setup({
      overrides: { WATCH_DAILY_CALL_CAP: 1 },
    });
    await owner.post("/api/watches").send(rainWatch()).expect(201);
    await owner.post("/api/watches").send(rainWatch("Goa")).expect(201);
    expect(await app.watchService.tick()).toMatchObject({
      checked: 1,
      capped: 1,
    });
  });

  it("disables weather watches in backend demo mode", async () => {
    const { app, owner, forecast } = await setup({
      overrides: { DEMO_MODE: true },
    });
    expect(
      (await owner.get("/api/watches/capabilities")).body.weatherAvailable,
    ).toBe(false);
    expect(
      (await owner.post("/api/watches").send(rainWatch()).expect(503)).body
        .code,
    ).toBe("WATCH_PROVIDER_DISABLED");
    expect(await app.watchService.tick()).toMatchObject({
      checked: 0,
      created: 0,
    });
    expect(forecast).not.toHaveBeenCalled();
  });

  it("actually runs an inline scheduled scan without a trigger request", async () => {
    const { app, owner } = await setup();
    const { body: watch } = await owner
      .post("/api/watches")
      .send(rainWatch())
      .expect(201);
    const scheduler = createWatchScheduler({
      config: { WATCH_TICK_MS: 20 },
      tick: () => app.watchService.tick(),
    });
    await scheduler.start();
    cleanup.push(() => scheduler.stop());
    await vi.waitFor(async () => {
      expect(
        (await owner.get(`/api/watches/${watch.id}/checks`)).body[0]?.outcome,
      ).toBe("clear");
    });
  });

  it("uses the repeatable job options and falls back to the inline timer if Redis cannot start", async () => {
    const scheduler = createWatchScheduler({
      config: { WATCH_TICK_MS: 60_000, REDIS_URL: "redis://127.0.0.1:1" },
      tick: async () => {},
      createBull: () => ({
        start: async () => {
          throw new Error("ECONNREFUSED");
        },
        stop: async () => {},
      }),
    });
    expect(scheduler.kind).toBe("bullmq");
    expect(repeatJobOptions(60_000)).toMatchObject({
      repeat: { every: 60_000 },
    });
    await scheduler.start();
    expect(scheduler.kind).toBe("inline");
    await scheduler.stop();
  });
});

// Tests the tool layer: offline fixtures, determinism and schema boundaries.
import { describe, expect, it, vi } from "vitest";
import { UpstreamError, ValidationError } from "@trippilot/shared/schemas";
import { loadConfig } from "../config.js";
import {
  createLiveToolset,
  createMockToolset,
  createToolset,
} from "./index.js";

const origin = { city: "Bengaluru", country: "India" };
const destination = { city: "Goa", country: "India" };

const demoConfig = () => loadConfig({ DEMO_MODE: "1" });

const reply = (body, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
});

describe("demo toolset", () => {
  it("is selected in demo mode and answers every tool offline", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("network access is disabled");
    });
    const tools = createToolset({ config: demoConfig(), fetchImpl });
    expect(tools.mode).toBe("demo");

    const place = (await tools.geocode.run(destination)).matches[0];
    const weather = await tools.weather.run({
      lat: place.lat,
      lng: place.lng,
      startDate: "2027-02-01",
      endDate: "2027-02-04",
    });
    const flights = await tools.flights.run({
      origin,
      destination,
      date: "2027-02-01",
      travelers: 2,
    });
    const stays = await tools.stays.run({
      city: destination,
      checkIn: "2027-02-01",
      checkOut: "2027-02-04",
      travelers: 2,
    });

    expect(place.name).toBe("Goa");
    expect(weather.days).toHaveLength(4);
    expect(flights.options).toHaveLength(2);
    expect(stays.nights).toBe(3);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("fixtures", () => {
  const tools = createMockToolset();

  it("geocodes a fixture city and returns no match for an unknown one", async () => {
    const goa = await tools.geocode.run(destination);
    const nowhere = await tools.geocode.run({ city: "Atlantis" });

    expect(goa.matches[0]).toMatchObject({ name: "Goa", source: "fixtures" });
    expect(nowhere.matches).toEqual([]);
  });

  it("returns indicative flights deterministically", async () => {
    const query = { origin, destination, date: "2027-02-01", travelers: 2 };
    const first = await tools.flights.run(query);
    const second = await tools.flights.run(query);
    const option = first.options[0];

    expect(first).toEqual(second);
    expect(first.indicative).toBe(true);
    expect(first.options).toHaveLength(2);
    // Every fixture price is an estimate and names where it came from.
    expect(option.priceIsEstimate).toBe(true);
    expect(option.source).toContain("fixtures");
    expect(option.mode).toBe("flight");
    expect(new Date(option.arrivalAt).getTime()).toBeGreaterThan(
      new Date(option.departureAt).getTime(),
    );
    expect(option.pricePerTraveler).toBeGreaterThan(0);
  });

  it("marks stay prices as estimates", async () => {
    const stays = await tools.stays.run({
      city: destination,
      checkIn: "2027-02-01",
      checkOut: "2027-02-04",
      travelers: 2,
    });

    expect(stays.stays.length).toBeGreaterThan(0);
    for (const stay of stays.stays) {
      expect(stay.estimated).toBe(true);
      expect(stay.currency).toBe("INR");
    }
  });

  it("generates the same weather twice", async () => {
    const query = {
      lat: 15.2993,
      lng: 74.124,
      startDate: "2027-02-01",
      endDate: "2027-02-04",
    };
    const first = await tools.weather.run(query);
    const second = await tools.weather.run(query);

    expect(first).toEqual(second);
    expect(first.days.map((day) => day.date)).toEqual([
      "2027-02-01",
      "2027-02-02",
      "2027-02-03",
      "2027-02-04",
    ]);
    for (const day of first.days) {
      expect(day.maxC).toBeGreaterThan(day.minC);
    }
  });

  it("finds fixture attractions near a city", async () => {
    const attractions = await tools.attractions.run({
      lat: 15.2993,
      lng: 74.124,
    });

    expect(attractions.source).toBe("fixtures");
    expect(attractions.places.length).toBeGreaterThan(0);
    for (const place of attractions.places) {
      expect(place.type).toBe("attraction");
    }
  });

  it("uses a fixture route when one exists and an estimate otherwise", async () => {
    const known = await tools.routing.run({
      from: { lat: 12.9716, lng: 77.5946 },
      to: { lat: 15.2993, lng: 74.124 },
    });
    const unknown = await tools.routing.run({
      from: { lat: 28.6139, lng: 77.209 },
      to: { lat: 26.9124, lng: 75.7873 },
    });

    expect(known).toMatchObject({ distanceKm: 560, source: "fixtures" });
    expect(unknown.source).toBe("haversine");
    expect(unknown.estimated).toBe(true);
    expect(unknown.distanceKm).toBeGreaterThan(200);
  });
});

describe("boundaries", () => {
  it("rejects invalid input before any call", async () => {
    const tools = createMockToolset();

    await expect(
      tools.flights.run({
        origin,
        destination,
        date: "2027-02-01",
        travelers: 0,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects an upstream payload that breaks the output contract", async () => {
    const tools = createLiveToolset({
      config: demoConfig(),
      fetchImpl: async () => reply({ results: "broken" }),
      sleep: async () => {},
    });

    await expect(
      tools.geocode.run({ city: "Unknown city" }),
    ).rejects.toBeInstanceOf(UpstreamError);
  });

  it("accepts a valid live geocoding payload", async () => {
    const tools = createLiveToolset({
      config: demoConfig(),
      fixtures: { cities: [] },
      fetchImpl: async () =>
        reply({
          results: [
            {
              name: "Udaipur",
              latitude: 24.5854,
              longitude: 73.7125,
              admin1: "Rajasthan",
              country: "India",
            },
          ],
        }),
      sleep: async () => {},
    });

    const result = await tools.geocode.run({
      city: "Udaipur, Rajasthan, India",
    });
    expect(result.matches[0]).toMatchObject({
      name: "Udaipur",
      lat: 24.5854,
      source: "open-meteo geocoding",
    });
  });

  it("falls back to fixtures when attractions cannot be fetched", async () => {
    const fetchImpl = vi.fn(async () => reply({}, 500));
    const tools = createLiveToolset({
      config: demoConfig(),
      fetchImpl,
      sleep: async () => {},
    });

    const result = await tools.attractions.run({ lat: 15.2993, lng: 74.124 });

    expect(result.source).toBe("fixtures");
    expect(result.places.length).toBeGreaterThan(0);
  });
});

it("labels a validated forecast cache hit separately from a fresh response", async () => {
  const now = () => Date.parse("2028-01-01T00:00:00Z");
  const date = "2028-01-02";
  const fetchImpl = vi.fn(async () =>
    reply({
      daily: {
        time: [date],
        temperature_2m_min: [8],
        temperature_2m_max: [24],
        precipitation_sum: [0],
        weather_code: [0],
      },
    }),
  );
  const tools = createLiveToolset({ config: demoConfig(), fetchImpl, now });
  const input = { lat: 26.9124, lng: 75.7873, startDate: date, endDate: date };
  const fresh = await tools.weather.run(input);
  const cached = await tools.weather.run(input);
  expect(fresh.source).toBe("open-meteo");
  expect(cached).toEqual({ ...fresh, source: "open-meteo (cached)" });
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});

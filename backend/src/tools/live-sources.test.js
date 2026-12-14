// Covers Open-Meteo city lookup, Wikipedia research and lodging categories.
import { describe, expect, it } from "vitest";
import { loadConfig } from "../config.js";
import { createLiveToolset, createMockToolset } from "./index.js";

const config = loadConfig({
  DEMO_MODE: "0",
  LLM_PROVIDER: "ollama",
  HTTP_RETRIES: "0",
});
const city = (name, admin1, population) => ({
  name,
  admin1,
  population,
  country: "India",
  latitude: 26.9,
  longitude: 75.8,
});
const tools = (body, status = 200) =>
  createLiveToolset({
    config,
    fetchImpl: async () => Response.json(body, { status }),
    sleep: async () => {},
  });

describe("live sources", () => {
  it("picks a clearly dominant city and keeps real ambiguity", async () => {
    const dominant = await tools({
      results: [
        city("Jaipur", "Rajasthan", 3_000_000),
        city("Jaipur", "Assam"),
      ],
    }).geocode.run({ city: "Jaipur" });
    expect(dominant.matches.map((m) => m.displayName)).toEqual([
      "Jaipur, Rajasthan, India",
    ]);
    const ambiguous = await tools({
      results: [city("Rampur", "Uttar Pradesh"), city("Rampur", "Bihar")],
    }).geocode.run({ city: "Rampur" });
    expect(ambiguous.matches).toHaveLength(2);
  });

  it("keeps landmarks and drops stations from Wikipedia results", async () => {
    const page = (pageid, title, description) => ({
      pageid,
      index: pageid,
      title,
      description,
      fullurl: `https://en.wikipedia.org/?curid=${pageid}`,
      coordinates: [{ lat: 26.9, lon: 75.8 }],
    });
    const result = await tools({
      query: {
        pages: [
          page(1, "Amber Fort", "World Heritage Site in India"),
          page(2, "Durgapura railway station", "Railway station in India"),
          page(3, "Jaipur district", "District of Rajasthan"),
        ],
      },
    }).attractions.run({ lat: 26.9, lng: 75.8 });
    expect(result.places.map((place) => place.name)).toEqual(["Amber Fort"]);
  });

  it("falls back to the labelled catalogue when research fails", async () => {
    const result = await tools({}, 503).attractions.run({
      lat: 26.9124,
      lng: 75.7873,
    });
    expect(result.source).toBe("fixtures");
  });

  it("offers lodging categories, not invented properties, for any city", async () => {
    const result = await createMockToolset().stays.run({
      city: { city: "Darjeeling" },
      coordinates: { lat: 23.26, lng: 77.4 },
      checkIn: "2027-01-10",
      checkOut: "2027-01-12",
      travelers: 2,
    });
    expect(result.nights).toBe(2);
    expect(result.stays.map((stay) => stay.id)).toEqual([
      "stay-budget",
      "stay-mid",
      "stay-comfort",
    ]);
  });
});

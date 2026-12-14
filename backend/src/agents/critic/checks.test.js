// Tests each critic check on its own, plus the clean case and the no-LLM rule.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { computeBreakdown } from "../budget/costs.js";
import { createCriticAgent } from "../critic-agent.js";

const request = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-03",
  travelers: 1,
  budget: 15000,
  currency: "INR",
};

const transport = {
  options: [
    {
      id: "tr-1",
      mode: "flight",
      name: "Test flight",
      origin: { city: "Bengaluru", country: "India" },
      destination: { city: "Goa", country: "India" },
      departureAt: "2027-02-01T09:00:00.000Z",
      arrivalAt: "2027-02-01T10:30:00.000Z",
      durationMinutes: 90,
      pricePerTraveler: 3000,
      currency: "INR",
      comfort: "comfortable",
      priceIsEstimate: true,
      departureIsEstimate: true,
      source: "Flight fixtures (indicative)",
    },
  ],
  picks: [],
  route: null,
  source: "test",
};

const stay = {
  stays: [
    {
      id: "st-1",
      name: "Palolem beach huts",
      area: "Palolem",
      lat: 15.01,
      lng: 74.02,
      perNightEstimate: 2000,
      currency: "INR",
      estimated: true,
      source: "test",
    },
  ],
  nights: 2,
};

const attractions = {
  places: [
    { id: "at-1", name: "Colva beach", lat: 15, lng: 73.9, type: "attraction" },
  ],
  source: "test",
};

const clearDays = ["2027-02-01", "2027-02-02", "2027-02-03"].map((date) => ({
  date,
  minC: 20,
  maxC: 30,
  summary: "Clear",
  precipitationMm: 0,
}));
const weather = { days: clearDays, source: "test" };

const breakdown = computeBreakdown({
  request,
  transport,
  stay,
  attractions,
  replanCount: 2,
});

const item = (id, title, entityIds, estimatedCost, extra = {}) => ({
  id,
  title,
  entityIds,
  estimatedCost,
  ...extra,
});

const cleanDays = () => [
  {
    date: "2027-02-01",
    items: [
      item("i-1", "Test flight to Goa", ["tr-1"], 3000, {
        startTime: "2027-02-01T09:00:00.000Z",
        endTime: "2027-02-01T10:30:00.000Z",
      }),
      item("i-2", "Police checkpoint visit", ["st-1"], 4000),
    ],
  },
  {
    date: "2027-02-02",
    items: [
      item("i-3", "Palolem beach huts", ["st-1"], 0),
      item("i-4", "Colva beach", ["at-1"], 0),
    ],
  },
  {
    date: "2027-02-03",
    items: [item("i-5", "Return home", ["tr-1"], 0)],
  },
];

const critic = createCriticAgent();

const review = (overrides = {}) =>
  critic.run({
    request,
    breakdown,
    transport,
    stay,
    attractions,
    weather,
    itinerary: { days: cleanDays(), currency: "INR", estimatedTotal: 7000 },
    ...overrides,
  });

const codes = (result, key = "violations") =>
  result.data[key].map((entry) => entry.code);

describe("critic checks", () => {
  it("passes a clean round-trip plan without a return warning", () => {
    const result = review();
    expect(result.data.passed).toBe(true);
    expect(result.data.violations).toEqual([]);
    expect(codes(result, "warnings")).not.toContain("COVERAGE");
  });

  it("catches UNKNOWN_ENTITY for a planted fake hotel", () => {
    const days = cleanDays();
    days[1].items.push(
      item("i-fake", "Hotel Atlantis Grand", ["hotel-atlantis-grand"], 0),
    );
    const result = review({
      itinerary: { days, currency: "INR", estimatedTotal: 7000 },
    });
    expect(result.data.passed).toBe(false);
    expect(codes(result)).toContain("UNKNOWN_ENTITY");
    expect(result.data.violations[0].message).toContain("hotel-atlantis-grand");
  });

  it("catches TIME_OVERLAP between two items on one day", () => {
    const days = cleanDays();
    days[0].items.push(
      item("i-clash", "Sunset cruise", ["at-1"], 0, {
        startTime: "2027-02-01T10:00:00.000Z",
        endTime: "2027-02-01T12:00:00.000Z",
      }),
    );
    const result = review({
      itinerary: { days, currency: "INR", estimatedTotal: 7000 },
    });
    expect(result.data.passed).toBe(false);
    expect(codes(result)).toContain("TIME_OVERLAP");
  });

  it("catches DATE_RANGE when a day is missing", () => {
    const days = cleanDays().filter((day) => day.date !== "2027-02-02");
    const result = review({
      itinerary: { days, currency: "INR", estimatedTotal: 7000 },
    });
    expect(result.data.passed).toBe(false);
    expect(codes(result)).toContain("DATE_RANGE");
    expect(result.data.violations[0].message).toContain("2027-02-02");
  });

  it("catches BUDGET when the items exceed the budget", () => {
    const days = cleanDays();
    days[0].items.push(item("i-gold", "Gold plated room", ["st-1"], 40000));
    const result = review({
      itinerary: { days, currency: "INR", estimatedTotal: 47000 },
    });
    expect(result.data.passed).toBe(false);
    expect(codes(result)).toContain("BUDGET");
  });

  it("catches COVERAGE when no stay covers a night", () => {
    const days = cleanDays().map((day) => ({
      ...day,
      items: day.items.filter((entry) => !entry.entityIds.includes("st-1")),
    }));
    const result = review({
      itinerary: { days, currency: "INR", estimatedTotal: 3000 },
    });
    expect(result.data.passed).toBe(false);
    expect(codes(result)).toContain("COVERAGE");
  });

  it("warns WEATHER_CONFLICT without failing a wet outdoor day", () => {
    const wetWeather = {
      days: clearDays.map((day) =>
        day.date === "2027-02-02"
          ? { ...day, summary: "Heavy rain", precipitationMm: 12 }
          : day,
      ),
      source: "test",
    };
    const result = review({ weather: wetWeather });
    expect(result.data.passed).toBe(true);
    expect(codes(result, "warnings")).toContain("WEATHER_CONFLICT");
  });

  it("keeps the critic free of LLM code", () => {
    const source = [
      "backend/src/agents/critic-agent.js",
      "backend/src/agents/critic/checks.js",
    ]
      .map((path) => readFileSync(path, "utf8"))
      .join("\n");
    expect(source).not.toMatch(/langchain|langgraph|llm|gemini|openai/i);
  });
});

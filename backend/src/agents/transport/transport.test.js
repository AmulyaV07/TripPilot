// Tests feasibility rules, estimate labels, ranking and the Bengaluru-Goa set.
import { describe, expect, it } from "vitest";
import { createMockToolset } from "../../tools/index.js";
import { createTransportAgent } from "../transport-agent.js";
import { checkTransportMode } from "../critic/checks.js";
import { SELF_DRIVE } from "./config.js";
import { cabEstimate, localTransportFor, trainEstimate } from "./estimates.js";
import {
  feasibleModes,
  ferryRouteExists,
  modeIsFeasible,
  selfDriveAllowed,
} from "./feasibility.js";
import { rankTransportOptions } from "./ranking.js";

const origin = {
  name: "Bengaluru",
  lat: 12.97,
  lng: 77.59,
  displayName: "Bengaluru, Karnataka, India",
  country: "India",
  source: "fixtures",
};
const destination = {
  name: "Goa",
  lat: 15.49,
  lng: 73.82,
  displayName: "Goa, India",
  country: "India",
  source: "fixtures",
};
const request = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-04",
  travelers: 2,
  budget: 25000,
  currency: "INR",
  preferredModes: [],
};
const agent = createTransportAgent({
  tools: createMockToolset(),
  recorder: { record() {} },
});

const optionsFor = () => agent.run({ request, origin, destination });

describe("transport feasibility", () => {
  it("offers flight, train, bus, cab and self-drive from Bengaluru to Goa", async () => {
    const result = await optionsFor();
    const modes = result.data.options.map((option) => option.mode);
    expect(modes).toEqual(
      expect.arrayContaining(["flight", "train", "bus", "cab", "self-drive"]),
    );
    // No water route is listed for this pair, so no ferry may appear.
    expect(modes).not.toContain("ferry");
  });

  it("labels every option as an estimate and names its source table", async () => {
    const result = await optionsFor();
    expect(result.data.options.length).toBeGreaterThan(0);
    for (const option of result.data.options) {
      expect(option.priceIsEstimate).toBe(true);
      expect(option.departureIsEstimate).toBe(true);
      expect(option.source.length).toBeGreaterThan(3);
      expect(option.comfort).toMatch(/basic|standard|comfortable/);
    }
  });

  it("never offers a ferry where no listed route exists", () => {
    expect(ferryRouteExists("Goa", "Bengaluru")).toBe(false);
    expect(ferryRouteExists("Mumbai", "Alibaug")).toBe(true);
    expect(
      modeIsFeasible({
        mode: "ferry",
        originCity: "Bengaluru",
        destinationCity: "Goa",
        distanceKm: 560,
      }),
    ).toBe(false);
  });

  it("offers self-drive only under the configured distance limit", () => {
    expect(selfDriveAllowed(SELF_DRIVE.maxKm)).toBe(true);
    expect(selfDriveAllowed(SELF_DRIVE.maxKm + 1)).toBe(false);
    expect(
      feasibleModes({
        originCity: "Bengaluru",
        destinationCity: "Goa",
        distanceKm: 560,
      }),
    ).toContain("self-drive");
    expect(
      feasibleModes({
        originCity: "Kochi",
        destinationCity: "Goa",
        distanceKm: 720,
      }),
    ).not.toContain("self-drive");
  });

  it("drops scheduled modes for cities with no known coverage", () => {
    const modes = feasibleModes({
      originCity: "Atlantis",
      destinationCity: "Goa",
      distanceKm: 400,
    });
    expect(modes).toEqual(["cab", "self-drive"]);
  });
});

describe("transport estimates", () => {
  it("prices a train from the rail table, never a timetable", () => {
    const train = trainEstimate({
      date: "2027-02-01",
      distanceKm: 560,
      travelers: 2,
      origin: request.origin,
      destination: request.destination,
    });
    expect(train.pricePerTraveler).toBe(Math.max(480, Math.round(560 * 1.45)));
    expect(train.source).toBe("Rail fare table · 3AC");
    expect(train.departureIsEstimate).toBe(true);
    expect(train.durationMinutes).toBeGreaterThan(0);
  });

  it("prices a cab per car and shows the per-traveller share", () => {
    const cab = cabEstimate({
      date: "2027-02-01",
      distanceKm: 560,
      travelers: 4,
      origin: request.origin,
      destination: request.destination,
    });
    expect(cab.pricePerTraveler).toBe(Math.round((250 + 560 * 14) / 4));
    expect(cab.source).toContain("Cab rate table");
  });

  it("reads local transport from the destination tier table", () => {
    expect(localTransportFor("Goa")).toMatchObject({
      tier: "tier-2",
      mode: "metro",
      perDay: 120,
    });
    expect(localTransportFor("Hampi").tier).toBe("tier-3");
    expect(localTransportFor("Munnar").options).toHaveProperty("auto");
  });
});

describe("transport ranking", () => {
  it("returns at most four picks with no repeated option", async () => {
    const result = await optionsFor();
    const picks = result.data.picks;
    expect(picks.length).toBeGreaterThan(0);
    expect(picks.length).toBeLessThanOrEqual(4);
    expect(new Set(picks.map((pick) => pick.optionId)).size).toBe(picks.length);
    expect(picks.map((pick) => pick.label)).toContain("cheapest");
  });

  it("keeps every pick inside the returned options", () => {
    const picks = rankTransportOptions([
      {
        id: "a",
        pricePerTraveler: 100,
        durationMinutes: 600,
        comfort: "basic",
      },
      {
        id: "b",
        pricePerTraveler: 900,
        durationMinutes: 90,
        comfort: "comfortable",
      },
    ]);
    // One option never takes two labels, so two options give two picks.
    expect(picks).toEqual([
      { optionId: "a", label: "cheapest" },
      { optionId: "b", label: "fastest" },
    ]);
  });
});

describe("critic transport rule", () => {
  const breakdown = {
    selected: { transportId: "ferry-1", transportMode: "ferry" },
  };

  it("rejects a ferry on a route with no ferry", () => {
    const violations = checkTransportMode({
      request,
      breakdown,
      transport: {
        options: [
          {
            id: "ferry-1",
            mode: "ferry",
            distanceKm: 0,
          },
        ],
        route: { distanceKm: 560 },
      },
    });
    expect(violations.map((entry) => entry.code)).toContain(
      "MODE_NOT_FEASIBLE",
    );
  });

  it("accepts a mode the tables allow", () => {
    expect(
      checkTransportMode({
        request,
        breakdown: { selected: { transportId: "train-1" } },
        transport: { options: [{ id: "train-1", mode: "train" }], route: null },
      }),
    ).toEqual([]);
  });
});

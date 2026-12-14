// Tests that a typed destination without a country can still start a plan.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { MockApiClient } from "./mock-client.js";

const request = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Kochi" },
  departureDate: "2027-04-01",
  returnDate: "2027-04-04",
  travelers: 2,
  budget: 40000,
  currency: "INR",
  preferredModes: [],
};

afterEach(() => {
  window.localStorage.clear();
});

describe("starting a trip", () => {
  it("accepts a destination the form typed without a country", async () => {
    const client = new MockApiClient();
    const started = await client.startTrip(request);
    expect(started.runId).toBeTruthy();
    const trips = await client.listTrips();
    expect(trips.some((trip) => trip.title === "Kochi trip")).toBe(true);
  });
});

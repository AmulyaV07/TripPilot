// Tests the public projection accepts the dates Prisma returns.
import { describe, expect, it } from "vitest";
import { publicTrip } from "./public-trip.js";

const run = {
  id: "run-prisma",
  request: {
    origin: { city: "Bengaluru", country: "India" },
    destination: { city: "Goa", country: "India" },
    departureDate: "2027-04-01",
    returnDate: "2027-04-04",
    travelers: 1,
  },
  result: null,
  createdAt: new Date("2026-11-22T12:00:00.000Z"),
  finishedAt: new Date("2026-11-22T12:05:00.000Z"),
};

describe("public trip projection", () => {
  it("serialises Date timestamps from the Prisma store", () => {
    const view = publicTrip(run);
    expect(view.updatedAt).toBe("2026-11-22T12:05:00.000Z");
    expect(JSON.stringify(view)).not.toContain("notes");
  });
});

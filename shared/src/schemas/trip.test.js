// Tests the trip test module.
import { describe, expect, it } from "vitest";
import { runEventSchema } from "./events.js";
import { stageResultSchema } from "./stage.js";
import { storedTripRequestSchema, tripRequestSchema } from "./trip.js";
import { z } from "zod";
const validRequest = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-04",
  travelers: 2,
  budget: 15000,
  currency: "INR",
};
describe("trip request contract", () => {
  it("can read a past trip but cannot start a new plan in the past", () => {
    const pastTrip = {
      ...validRequest,
      departureDate: "2000-02-01",
      returnDate: "2000-02-04",
    };
    expect(storedTripRequestSchema.safeParse(pastTrip).success).toBe(true);
    expect(tripRequestSchema.safeParse(pastTrip).success).toBe(false);
  });
  it("accepts a valid trip request", () => {
    expect(tripRequestSchema.parse(validRequest).destination.city).toBe("Goa");
  });
  it.each([
    ["missing origin", { ...validRequest, origin: undefined }],
    ["malformed date", { ...validRequest, departureDate: "next Friday" }],
    ["return before departure", { ...validRequest, returnDate: "2027-01-31" }],
    ["zero travelers", { ...validRequest, travelers: 0 }],
    ["negative budget", { ...validRequest, budget: -500 }],
  ])("rejects %s with a path-specific error", (_caseName, request) => {
    const result = tripRequestSchema.safeParse(request);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
      expect(result.error.issues[0]?.path.length).toBeGreaterThan(0);
      expect(result.error.issues[0]?.message).not.toBe("");
    }
  });
});
describe("shared contracts", () => {
  it("validates a typed stage result", () => {
    const resultSchema = stageResultSchema(
      z.object({ count: z.number().int() }),
    );
    expect(
      resultSchema.parse({
        status: "degraded",
        data: { count: 2 },
        errors: [],
      }),
    ).toMatchObject({ status: "degraded", data: { count: 2 } });
  });
  it("rejects a run event with an unknown event type", () => {
    expect(() =>
      runEventSchema.parse({ type: "run.unknown", runId: "r1" }),
    ).toThrow();
  });
});

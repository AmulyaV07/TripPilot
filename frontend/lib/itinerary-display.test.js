// Tests the time labels shown in both itinerary views.
import { expect, it } from "vitest";
import { itineraryTimeLabel } from "./itinerary-display.js";

it("displays recorded local times, overnight stays and unscheduled activities", () => {
  expect(
    itineraryTimeLabel({
      title: "Ride",
      startTime: "2027-02-01T13:15:00+05:30",
    }),
  ).toMatch(/1:15.*pm/i);
  expect(itineraryTimeLabel({ title: "Night at your accommodation" })).toBe(
    "Overnight stay",
  );
  expect(itineraryTimeLabel({ title: "Visit the museum" })).toBe(
    "Time flexible",
  );
});

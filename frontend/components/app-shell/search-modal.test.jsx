// Covers search validation, traveler boundaries and trip handoff behavior.
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import { fixtureTrips } from "../../lib/mock/fixtures.js";
import {
  SearchModal,
  changeTravelerCount,
  searchSchema,
} from "./search-modal.jsx";

function CurrentPath() {
  const location = useLocation();
  return (
    <output data-testid="current-path">
      {location.pathname}
      {location.search}
    </output>
  );
}

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
});

describe("search modal", () => {
  it("rejects missing prompt and same origin/destination values", () => {
    const base = {
      prompt: "",
      origin: "Bengaluru",
      destination: "Bengaluru",
      departureDate: "2027-01-18",
      returnDate: "2027-01-21",
      travelers: 1,
    };
    expect(searchSchema.safeParse(base).success).toBe(false);
    expect(
      searchSchema.safeParse({
        ...base,
        prompt: "A quiet weekend",
        destination: "Goa",
      }).success,
    ).toBe(true);
  });

  it("keeps adults at one and caps adults plus children at twelve", () => {
    const initial = { adults: 1, children: 0, infants: 0, pets: 0 };
    expect(changeTravelerCount(initial, "adults", -1)).toBe(initial);
    const full = { adults: 9, children: 3, infants: 0, pets: 0 };
    expect(changeTravelerCount(full, "children", 1)).toBe(full);
    const adultLimit = { adults: 9, children: 0, infants: 0, pets: 0 };
    expect(changeTravelerCount(adultLimit, "adults", 1)).toBe(adultLimit);
    expect(changeTravelerCount(full, "infants", 1).infants).toBe(1);
    const petLimit = { ...initial, pets: 4 };
    expect(changeTravelerCount(petLimit, "pets", 1)).toBe(petLimit);
  });

  it("persists created trips through the mock API client", async () => {
    window.localStorage.clear();
    const client = new MockApiClient();
    const trip = { ...fixtureTrips[0], id: "trip-f7-persisted" };
    await client.createTrip(trip);
    expect(await new MockApiClient().getTrip(trip.id)).toEqual(trip);
  });

  it("creates a trip, starts its mock stream and navigates to its workspace", async () => {
    const user = userEvent.setup();
    const client = {
      startTrip: vi.fn(async () => ({
        tripId: "trip-demo-1",
        runId: "run-demo-1",
        scenario: "happy",
      })),
    };
    render(
      <MemoryRouter initialEntries={["/app"]}>
        <SearchModal
          client={client}
          category="stays"
          onOpenChange={() => {}}
          open
        />
        <Routes>
          <Route path="*" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>,
    );
    await user.type(
      screen.getByRole("textbox", { name: "Trip details" }),
      "Three relaxed days by the sea",
    );
    const whereButton = screen.getByRole("button", { name: /Where/ });
    await user.click(whereButton);
    expect(whereButton.getAttribute("aria-expanded")).toBe("true");
    const destination = screen.getByRole("textbox", { name: "Destination" });
    await user.type(destination, "Goa");
    await user.click(
      await screen.findByRole("option", { name: "Goa, India · GOI" }),
    );
    await user.click(screen.getByRole("button", { name: "Find" }));
    expect((await screen.findByTestId("current-path")).textContent).toContain(
      "/app/trips/trip-",
    );
    expect(screen.getByTestId("current-path").textContent).toContain(
      "runId=run-demo-1",
    );
    expect(client.startTrip).toHaveBeenCalledWith(
      expect.objectContaining({
        destination: { city: "Goa", country: "India" },
        travelers: 1,
      }),
    );
  });
});

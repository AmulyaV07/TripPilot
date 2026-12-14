// Tests trip hub navigation links and the count shown on each tile.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TripNavigationTiles } from "./trip-workspace.jsx";

afterEach(cleanup);

describe("trip navigation tiles", () => {
  it("does not show zero for unloaded section counts", () => {
    render(
      <MemoryRouter>
        <TripNavigationTiles tripId="trip-goa" />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("link", { name: "Bookings", exact: true }),
    ).toBeTruthy();
    expect(screen.queryByText("0")).toBeNull();
  });

  it("renders six subpage links with their counts", () => {
    render(
      <MemoryRouter>
        <TripNavigationTiles
          tripId="trip-goa"
          counts={{
            ideas: 4,
            itinerary: 9,
            bookings: 2,
            media: 3,
            preferences: 3,
            calendar: 3,
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen
        .getByRole("navigation", { name: "Trip sections" })
        .querySelectorAll("a"),
    ).toHaveLength(6);
    expect(
      screen.getByRole("link", { name: "Ideas 4" }).getAttribute("href"),
    ).toBe("/app/trips/trip-goa/ideas");
    expect(
      screen
        .getByRole("link", { name: "Calendar & export 3" })
        .getAttribute("href"),
    ).toBe("/app/trips/trip-goa/calendar");
    expect(
      screen.getByRole("link", { name: "Media 3" }).getAttribute("href"),
    ).toBe("/app/trips/trip-goa/media");
  });
});

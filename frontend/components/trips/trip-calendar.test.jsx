// Covers calendar event rendering and the iCalendar export representation.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import { fixtureTrips } from "../../lib/mock/fixtures.js";
import TripCalendarPage, { formatCalendarIcs } from "./trip-calendar.jsx";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Trip calendar", () => {
  it("shows itinerary days and related bookings in the departure month", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <MemoryRouter initialEntries={["/app/trips/trip-bengaluru-goa/calendar"]}>
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/app/trips/:tripId/calendar"
              element={<TripCalendarPage client={new MockApiClient()} />}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Calendar" }),
    ).toBeTruthy();
    expect(screen.getByText("Dona Paula waterfront")).toBeTruthy();
    expect(screen.getByText("The Hosteller Goa · 3 nights")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Export .ics" })).toBeTruthy();
  });

  it("exports itinerary days and the trip's bookings as escaped all-day events", () => {
    const trip = fixtureTrips.find((item) => item.id === "trip-bengaluru-goa");
    const content = formatCalendarIcs(trip, [
      {
        id: "booking-test",
        tripId: trip.id,
        type: "stay",
        title: "Stay, Goa; confirmed",
        date: "2027-01-18",
        cost: 200,
        currency: "INR",
        status: "booked",
      },
    ]);
    expect(content).toContain("BEGIN:VCALENDAR");
    expect(content).toContain("DTSTART;VALUE=DATE:20270118");
    expect(content).toContain("SUMMARY:Stay\\, Goa\\; confirmed");
    expect(content).toContain("END:VCALENDAR");
  });
});

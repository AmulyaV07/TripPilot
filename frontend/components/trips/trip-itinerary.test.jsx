// Tests itinerary rendering and the copied plain-text schedule.
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import TripItineraryPage, { formatItineraryText } from "./trip-itinerary.jsx";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("Trip itinerary", () => {
  it("renders the trip's day-by-day schedule", async () => {
    const client = new MockApiClient();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <MemoryRouter
        initialEntries={["/app/trips/trip-bengaluru-goa/itinerary"]}
      >
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/app/trips/:tripId/itinerary"
              element={<TripItineraryPage client={client} />}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Your itinerary" }),
    ).toBeTruthy();
    expect(screen.getByText("Walk the Fontainhas lanes")).toBeTruthy();
    expect(document.querySelectorAll(".trip-itinerary-day")).toHaveLength(3);
  });

  it("copies the plan as readable plain text", async () => {
    const trip = await new MockApiClient().getTrip("trip-bengaluru-goa");
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <MemoryRouter
        initialEntries={["/app/trips/trip-bengaluru-goa/itinerary"]}
      >
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/app/trips/:tripId/itinerary"
              element={
                <TripItineraryPage client={{ getTrip: async () => trip }} />
              }
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    );
    await user.click(
      await screen.findByRole("button", { name: "Copy itinerary" }),
    );
    expect(writeText).toHaveBeenCalledWith(formatItineraryText(trip));
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("formats each day and total for sharing", async () => {
    const trip = await new MockApiClient().getTrip("trip-bengaluru-goa");
    const text = formatItineraryText(trip);
    expect(text).toContain("Day 1 ·");
    expect(text).toContain("Walk the Fontainhas lanes");
    expect(text).toContain("Estimated total (priced items):");
  });
});

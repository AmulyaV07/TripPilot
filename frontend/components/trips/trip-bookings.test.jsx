// Tests the booking list and its user-visible status label.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import TripBookingsPage from "./trip-bookings.jsx";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Trip bookings", () => {
  it("renders the trip's records and status chips", async () => {
    const client = new MockApiClient();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <MemoryRouter initialEntries={["/app/trips/trip-bengaluru-goa/bookings"]}>
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/app/trips/:tripId/bookings"
              element={<TripBookingsPage client={client} />}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Bookings" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "The Hosteller Goa · 3 nights" }),
    ).toBeTruthy();
    expect(screen.getByText("Planned")).toBeTruthy();
    expect(screen.getByText("₹6,600")).toBeTruthy();
  });
});

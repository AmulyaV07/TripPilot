// Tests the Ideas screen and the place-to-itinerary action.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import TripIdeasPage from "./trip-ideas.jsx";

function renderIdeas() {
  const client = new MockApiClient();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <MemoryRouter initialEntries={["/app/trips/trip-bengaluru-goa/ideas"]}>
      <QueryClientProvider client={queryClient}>
        <Routes>
          <Route
            path="/app/trips/:tripId/ideas"
            element={<TripIdeasPage client={client} />}
          />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return client;
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Trip Ideas", () => {
  it("renders grouped suggestions and a day selector", async () => {
    renderIdeas();
    expect(
      await screen.findByRole("heading", { name: "Good places for your trip" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Eats" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Experiences" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Add to day" })).toBeTruthy();
  });

  it("adds a suggested place to the selected day's itinerary", async () => {
    const user = userEvent.setup();
    const client = renderIdeas();
    await screen.findByRole("heading", { name: "Good places for your trip" });
    const card = screen.getByText("Palem Kitchen").closest("article");
    await user.click(
      within(card).getByRole("button", { name: "Add to itinerary" }),
    );
    await waitFor(async () => {
      const trip = await client.getTrip("trip-bengaluru-goa");
      expect(trip.itinerary.estimatedTotal).toBe(14100);
      expect(trip.itinerary.days[0].items.at(-1)).toMatchObject({
        costUnestimated: true,
      });
      expect(trip.itinerary.days[0].items).toHaveLength(4);
    });
    expect(
      await within(card).findByRole("button", { name: "Added" }),
    ).toBeTruthy();
  });
});

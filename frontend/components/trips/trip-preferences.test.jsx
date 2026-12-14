// Covers preference rendering and persistence for a single trip.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import TripPreferencesPage from "./trip-preferences.jsx";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Trip preferences", () => {
  it("saves trip-only choices and reloads them from mock storage", async () => {
    const user = userEvent.setup();
    const client = new MockApiClient();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <MemoryRouter
        initialEntries={["/app/trips/trip-bengaluru-goa/preferences"]}
      >
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/app/trips/:tripId/preferences"
              element={<TripPreferencesPage client={client} />}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "Preferences" });
    await user.click(screen.getByLabelText("Relaxed"));
    await user.click(screen.getByLabelText("Vegetarian"));
    await user.click(screen.getByLabelText("Economy"));
    await user.click(screen.getByRole("button", { name: "Save preferences" }));
    expect((await screen.findByRole("status")).textContent).toContain(
      "Preferences saved",
    );
    expect(await client.getTripPreferences("trip-bengaluru-goa")).toMatchObject(
      {
        pace: "relaxed",
        budgetLevel: "economy",
        dietary: ["Vegetarian"],
      },
    );
  });
});

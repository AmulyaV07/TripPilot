// Tests that home discovery cards fall back to a city cover when a run has no photos.
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../lib/api", () => ({
  apiClient: {
    getProfile: async () => ({ name: "Traveler" }),
    getAssistantSettings: async () => ({ name: "TripPilot" }),
    getHomeWeather: async () => ({
      city: "Kochi",
      temperatureC: 30,
      summary: "Partly cloudy",
    }),
  },
}));

vi.mock("../../lib/auth/auth-context.jsx", () => ({
  useAuth: () => ({ session: { name: "Traveler" } }),
}));

vi.mock("../../lib/api/queries.js", () => ({
  useDiscoveries: () => ({
    data: [
      {
        id: "k1",
        name: "Fort Kochi heritage house",
        category: "Stay · Fort Kochi",
        type: "stay",
      },
      {
        id: "k2",
        name: "Chinese Fishing Nets",
        category: "Kochi",
        type: "attraction",
      },
    ],
  }),
}));

import HomePage from "./home-page.jsx";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("HomePage discovery cards", () => {
  it("shows no borrowed photo for places a run has no photo for", async () => {
    render(
      <MemoryRouter>
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          <HomePage />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    const [stayCard] = await screen.findAllByText("Fort Kochi heritage house");
    const [placeCard] = screen.getAllByText("Chinese Fishing Nets");
    for (const card of [stayCard, placeCard])
      expect(
        card.closest(".home-discovery-card")?.querySelector("img"),
      ).toBeNull();
  });
});

// Tests onboarding validation, skip confirmation and Home profile summaries.
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import {
  onboardingBasicsSchema,
  onboardingProfileSchema,
  onboardingTravelStyleSchema,
  onboardingTripIntentSchema,
} from "@trippilot/shared/schemas";
import { apiClient } from "../../lib/api";
import { AuthProvider } from "../../lib/auth/auth-context.jsx";
import { useOnboardingStore } from "../../lib/onboarding/store.js";
import HomePage from "../app-shell/home-page.jsx";
import { OnboardingFlow } from "./onboarding-flow.jsx";

function CurrentPath() {
  const location = useLocation();
  return <output data-testid="current-path">{location.pathname}</output>;
}

const profile = {
  basics: {
    firstName: "Aditi",
    lastName: "Rao",
    homeCity: "Bengaluru",
    homeAddress: "Indiranagar",
    workAddress: "",
  },
  tripIntent: { tripInMind: "no" },
  travelStyle: {
    pace: "slow",
    interests: ["beaches", "food"],
    food: ["vegetarian"],
    budgetLevel: "balanced",
  },
};

function renderFlow() {
  return render(
    <MemoryRouter initialEntries={["/app/onboarding"]}>
      <OnboardingFlow />
      <Routes>
        <Route path="*" element={<CurrentPath />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  // These tests are not about the first-run tour; mark it seen so the modal
  // does not open and hide the Home headings from the accessibility tree.
  window.localStorage.setItem("trippilot.tour.v1", "done");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useOnboardingStore.getState().reset();
});

describe("onboarding profile", () => {
  it("validates basics, trip intent, style and the complete profile", () => {
    expect(onboardingBasicsSchema.safeParse(profile.basics).success).toBe(true);
    expect(
      onboardingBasicsSchema.safeParse({ ...profile.basics, firstName: " " })
        .success,
    ).toBe(false);
    expect(
      onboardingTripIntentSchema.safeParse(profile.tripIntent).success,
    ).toBe(true);
    expect(
      onboardingTripIntentSchema.safeParse({ tripInMind: "maybe" }).success,
    ).toBe(false);
    expect(
      onboardingTravelStyleSchema.safeParse(profile.travelStyle).success,
    ).toBe(true);
    expect(
      onboardingTravelStyleSchema.safeParse({
        ...profile.travelStyle,
        interests: [],
      }).success,
    ).toBe(false);
    expect(onboardingProfileSchema.safeParse(profile).success).toBe(true);
  });

  it("keeps Next disabled until each step is valid and saves the finished profile", async () => {
    const user = userEvent.setup();
    renderFlow();
    const next = screen.getByRole("button", { name: "Next" });
    expect(next.disabled).toBe(true);
    await user.type(
      screen.getByRole("textbox", { name: /First name/ }),
      "Aditi",
    );
    await user.type(screen.getByRole("textbox", { name: /Last name/ }), "Rao");
    await user.type(
      screen.getByRole("textbox", { name: /Home city/ }),
      "Bengaluru",
    );
    expect(next.disabled).toBe(false);
    await user.click(next);
    expect(
      screen.getByRole("heading", { name: "Your next destination" }),
    ).toBeTruthy();
    const tripNext = screen.getByRole("button", { name: "Next" });
    expect(tripNext.disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: /Not just yet/ }));
    await user.click(tripNext);
    const styleNext = screen.getByRole("button", { name: "Next" });
    expect(styleNext.disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: /Slow & spacious/ }));
    await user.click(screen.getByRole("button", { name: "Beaches" }));
    await user.click(screen.getByRole("button", { name: "Vegetarian" }));
    await user.click(screen.getByRole("button", { name: "Comfortable" }));
    expect(styleNext.disabled).toBe(false);
    await user.click(styleNext);
    await user.click(screen.getByRole("button", { name: "Finish setup" }));
    expect(screen.getByTestId("current-path").textContent).toBe("/app");
    expect(useOnboardingStore.getState().status).toBe("complete");
    expect(useOnboardingStore.getState().profile.basics.firstName).toBe(
      "Aditi",
    );
  });

  it("offers both skip choices and returns home only after Skip for now", async () => {
    const user = userEvent.setup();
    renderFlow();
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(
      screen.getByRole("heading", { name: "Skip setup for now?" }),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Keep going" }));
    expect(screen.getByRole("heading", { name: "Your profile" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Skip" }));
    await user.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(screen.getByTestId("current-path").textContent).toBe("/app");
    expect(useOnboardingStore.getState().status).toBe("skipped");
  });

  it("shows saved answers and a completed setup card on Home", () => {
    useOnboardingStore.getState().saveProfile(profile);
    vi.spyOn(apiClient, "listDiscoveries").mockResolvedValue([]);
    vi.spyOn(apiClient, "listSaved").mockResolvedValue([]);
    vi.spyOn(apiClient, "getHomeWeather").mockResolvedValue({
      city: "Goa",
      temperatureC: 29,
      summary: "Sunny",
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AuthProvider>
            <HomePage />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByText("Welcome, Aditi")).toBeTruthy();
    expect(
      screen.getByText(
        /Bengaluru home base · Relaxed pace · Vegetarian · Comfortable/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Assistant setup complete/ }),
    ).toBeTruthy();
  });

  it("renders Home when onboarding has not been completed", () => {
    vi.spyOn(apiClient, "listDiscoveries").mockResolvedValue([]);
    vi.spyOn(apiClient, "listSaved").mockResolvedValue([]);
    vi.spyOn(apiClient, "getHomeWeather").mockResolvedValue({
      city: "Goa",
      temperatureC: 29,
      summary: "Sunny",
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AuthProvider>
            <HomePage />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole("heading", { name: /Welcome,/ })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Set up travel profile" }),
    ).toBeTruthy();
  });
});

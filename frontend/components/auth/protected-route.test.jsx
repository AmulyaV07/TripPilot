// Tests protected and guest-only route redirects.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "../../lib/auth/auth-context.jsx";
import { mockAuthProvider } from "../../lib/auth/mock-provider.js";
import { ProtectedRoute } from "./protected-route.jsx";

function CurrentLocation() {
  const location = useLocation();
  return (
    <output data-testid="location">{`${location.pathname}${location.search}`}</output>
  );
}

function renderRoutes(initialEntry, appRoute) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<CurrentLocation />} />
          <Route path="/login" element={appRoute} />
          <Route path="/app/*" element={<CurrentLocation />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(async () => {
  cleanup();
  await mockAuthProvider.signOut();
});

describe("ProtectedRoute", () => {
  it("sends signed-out app visitors to login with a return path", async () => {
    const view = render(
      <MemoryRouter initialEntries={["/app?tab=trips"]}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<CurrentLocation />} />
            <Route path="/login" element={<CurrentLocation />} />
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <p>Private app</p>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    const location = await screen.findByTestId("location");
    expect(location.textContent.startsWith("/login?next=")).toBe(true);
    expect(
      new URLSearchParams(location.textContent.split("?")[1]).get("next"),
    ).toBe("/app?tab=trips");
    view.unmount();
  });

  it("sends signed-in visitors from login to their safe next path", async () => {
    await mockAuthProvider.signUp({
      name: "Traveler",
      email: "traveler@example.com",
      password: "trippilot123",
      termsAccepted: true,
    });
    renderRoutes(
      "/login?next=%2Fapp%2Ftrips%2Fgoa",
      <ProtectedRoute guestOnly>
        <p>Login page</p>
      </ProtectedRoute>,
    );
    expect((await screen.findByTestId("location")).textContent).toBe(
      "/app/trips/goa",
    );
  });

  it("does not allow an external next URL", async () => {
    await mockAuthProvider.signUp({
      name: "Traveler Two",
      email: "traveler-two@example.com",
      password: "trippilot123",
      termsAccepted: true,
    });
    renderRoutes(
      "/login?next=https%3A%2F%2Fevil.example",
      <ProtectedRoute guestOnly>
        <p>Login page</p>
      </ProtectedRoute>,
    );
    expect((await screen.findByTestId("location")).textContent).toBe("/app");
  });
});

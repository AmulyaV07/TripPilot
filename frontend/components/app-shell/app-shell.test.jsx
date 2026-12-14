// Tests keyboard access and active navigation states in the app shell.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "../../lib/auth/auth-context.jsx";
import { mockAuthProvider } from "../../lib/auth/mock-provider.js";
import { AppSidebar } from "./app-sidebar.jsx";

function RouteProbe() {
  const { pathname } = useLocation();
  return <output data-testid="route-path">{pathname}</output>;
}

function renderSidebar(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppSidebar expanded onExpandedChange={() => {}} />
        <Routes>
          <Route path="*" element={<RouteProbe />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(async () => {
  cleanup();
  await mockAuthProvider.signOut();
});

describe("app sidebar", () => {
  it.each([
    ["/app", "Home"],
    ["/app/chats", "Chats"],
    ["/app/chats/chat-goa", "Chats"],
    ["/app/trips/trip-goa/itinerary", "Trips"],
    ["/app/plan", "Plan"],
  ])("marks %s active under %s", (path, label) => {
    renderSidebar(path);
    expect(
      screen.getByRole("link", { name: label }).getAttribute("aria-current"),
    ).toBe("page");
  });

  it("supports Tab and Enter navigation from the rail", async () => {
    const user = userEvent.setup();
    renderSidebar("/app");
    const home = screen.getByRole("link", { name: "Home" });
    home.focus();
    await user.keyboard("{Tab}");
    expect(document.activeElement).toBe(
      screen.getByRole("link", { name: "Chats" }),
    );
    await user.keyboard("{Enter}");
    expect((await screen.findByTestId("route-path")).textContent).toBe(
      "/app/chats",
    );
  });
});

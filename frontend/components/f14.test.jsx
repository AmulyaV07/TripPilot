// Tests F14 palette and offline banner.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { MockApiClient } from "../lib/api/mock-client.js";
import CommandPalette, {
  openWorkspaceSearch,
} from "./global/command-palette.jsx";
import OfflineBanner from "./global/offline-banner.jsx";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  Object.defineProperty(navigator, "onLine", {
    value: true,
    configurable: true,
  });
});

function wrap(ui) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </MemoryRouter>,
  );
}

describe("F14", () => {
  it("opens palette with ctrl+k and navigates with arrows", async () => {
    const client = new MockApiClient();
    const user = userEvent.setup();
    wrap(<CommandPalette client={client} />);
    await user.keyboard("{Control>}k{/Control}");
    expect(await screen.findByPlaceholderText(/search trips/i)).toBeTruthy();
    await user.keyboard("{ArrowDown}");
    // no crash
  });
  it("shows offline banner when offline", () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      configurable: true,
    });
    render(<OfflineBanner />);
    expect(screen.getByRole("status")).toBeTruthy();
  });
  it("opens the same search from the workspace button and clears the previous query", async () => {
    const user = userEvent.setup();
    wrap(
      <>
        <button onClick={openWorkspaceSearch}>Search</button>
        <CommandPalette client={new MockApiClient()} />
      </>,
    );
    const button = screen.getByRole("button", { name: "Search" });
    await user.click(button);
    const search = await screen.findByRole("searchbox");
    expect(document.activeElement).toBe(search);
    await user.type(search, "inspiration");
    expect(screen.getByRole("button", { name: "Inspiration" })).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(document.activeElement).toBe(button);
    await user.click(button);
    expect((await screen.findByRole("searchbox")).value).toBe("");
  });
});

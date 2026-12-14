// Tests that the bell badge matches the unread count in the updates panel.
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { NotificationMenu } from "../app-shell/notification-menu.jsx";
import { UpdatesPage } from "./updates-page.jsx";

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchInterval: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <NotificationMenu />
        <UpdatesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("updates panel and bell", () => {
  it("shows the same unread count in the bell badge and the panel", async () => {
    renderPanel();
    const bell = await screen.findByRole("button", { name: /updates/i });
    await waitFor(() => expect(bell.textContent).toBe("1"));
    expect(await screen.findByText("1 unread")).toBeTruthy();
  });

  it("clears the badge when every update is read", async () => {
    const user = userEvent.setup();
    renderPanel();
    const bell = await screen.findByRole("button", { name: /updates/i });
    await waitFor(() => expect(bell.textContent).toBe("1"));
    await user.click(
      await screen.findByRole("button", { name: /mark all read/i }),
    );
    await waitFor(() => expect(bell.textContent).toBe(""));
    expect(await screen.findByText("0 unread")).toBeTruthy();
  });
});

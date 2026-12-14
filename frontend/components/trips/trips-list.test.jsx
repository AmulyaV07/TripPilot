// Tests the Trips list route and its undoable mock actions.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import { TripsList } from "./trips-list.jsx";

function renderTrips(client = new MockApiClient()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <TripsList client={client} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return { client, queryClient };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Trips list", () => {
  it("renders upcoming trips, sections, and its three views", async () => {
    renderTrips();
    expect(
      await screen.findByRole("textbox", { name: "Rename Three days in Goa" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Upcoming" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Unscheduled" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Bookings" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Calendar" })).toBeTruthy();
  });

  it("hides a trip without deleting it and restores it on undo", async () => {
    const user = userEvent.setup();
    const { client } = renderTrips();
    const title = await screen.findByRole("textbox", {
      name: "Rename Three days in Goa",
    });
    expect(title).toBeTruthy();
    await user.click(screen.getByLabelText("Actions for Three days in Goa"));
    await user.click(
      screen.getAllByRole("button", { name: "Hide from list" })[0],
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("textbox", { name: "Rename Three days in Goa" }),
      ).toBeNull(),
    );
    expect(await client.listTrips()).toHaveLength(1);
    expect(await client.getTrip("trip-bengaluru-goa")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(async () => expect(await client.listTrips()).toHaveLength(2));
    expect(
      await screen.findByRole("textbox", { name: "Rename Three days in Goa" }),
    ).toBeTruthy();
  });
});

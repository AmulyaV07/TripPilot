// Tests chat list, new-chat screen, and persisted conversation messages.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MockApiClient } from "../../lib/api/mock-client.js";
import ChatPage from "./chat-pages.jsx";

function renderPage(path, client = new MockApiClient()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider client={queryClient}>
        <Routes>
          <Route path="/app/chats" element={<ChatPage client={client} />} />
          <Route
            path="/app/chats/new"
            element={<ChatPage client={client} mode="new" />}
          />
          <Route
            path="/app/chats/:chatId"
            element={<ChatPage client={client} />}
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

describe("chat screens", () => {
  it("renders searchable past conversations", async () => {
    renderPage("/app/chats");
    expect(await screen.findByRole("heading", { name: "Chats" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Search chats" })).toBeTruthy();
    expect(screen.getByText("Three days in Goa")).toBeTruthy();
  });

  it("opens the new chat screen", async () => {
    renderPage("/app/chats/new");
    expect(
      await screen.findByRole("heading", {
        name: "Travel assistant",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Plan a trip" })).toBeTruthy();
  });

  it("keeps old trip notes readable and links to the travel assistant", async () => {
    const client = renderPage("/app/chats/trip-bengaluru-goa");
    expect(
      await screen.findByRole("heading", { name: "Three days in Goa" }),
    ).toBeTruthy();
    expect(
      (await client.listChats("trip-bengaluru-goa")).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByLabelText("Conversation messages").textContent,
    ).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Trip note" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "Ask the assistant" }),
    ).toBeTruthy();
  });
});

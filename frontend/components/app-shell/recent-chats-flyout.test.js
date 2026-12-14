// Ensures the sidebar flyout limits itself to the five newest chats.
import { describe, expect, it } from "vitest";
import { limitRecentChats } from "./recent-chats-flyout.jsx";

describe("recent chat list", () => {
  it("shows no more than the five newest conversations", () => {
    const chats = Array.from({ length: 7 }, (_, index) => ({
      id: `chat-${index}`,
      createdAt: `2027-01-${String(index + 1).padStart(2, "0")}T09:00:00.000Z`,
    }));
    expect(limitRecentChats(chats).map((chat) => chat.id)).toEqual([
      "chat-6",
      "chat-5",
      "chat-4",
      "chat-3",
      "chat-2",
    ]);
  });
});

// Shows searchable recent trip chats in a keyboard-friendly flyout.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/skeleton";

export function limitRecentChats(chats) {
  return [...chats]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .slice(0, 5);
}

async function loadRecentChats() {
  const [messages, threads] = await Promise.all([
    apiClient.listChats(),
    apiClient.listChatThreads(),
  ]);
  return limitRecentChats(
    threads.map((thread) => ({
      id: thread.id,
      title: thread.title,
      preview:
        messages
          .filter((message) => message.tripId === thread.tripId)
          .sort((first, second) =>
            second.createdAt.localeCompare(first.createdAt),
          )[0]?.content ?? "Start this conversation",
      createdAt: thread.updatedAt,
    })),
  );
}

export function RecentChatsFlyout({ onClose }) {
  const [search, setSearch] = useState("");
  const {
    data = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: ["app-shell", "recent-chats"],
    queryFn: loadRecentChats,
  });
  const chats = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? data.filter((chat) =>
          `${chat.title} ${chat.preview}`.toLowerCase().includes(query),
        )
      : data;
  }, [data, search]);

  return (
    <section
      aria-label="Recent chats"
      className="recent-chats-flyout"
      role="dialog"
    >
      <header>
        <div>
          <h2>Recent chats</h2>
          <p>Pick up where you left off.</p>
        </div>
        <button aria-label="Close recent chats" onClick={onClose} type="button">
          <X aria-hidden="true" />
        </button>
      </header>
      <label className="recent-chat-search">
        <Search aria-hidden="true" />
        <Input
          autoComplete="off"
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder="Search chats"
          type="search"
          value={search}
        />
      </label>
      {isPending ? (
        <div className="recent-chat-loading">
          <Skeleton />
          <Skeleton />
        </div>
      ) : isError ? (
        <p className="recent-chat-empty" role="status">
          Recent chats are unavailable right now.
        </p>
      ) : chats.length ? (
        <ul>
          {chats.map((chat) => (
            <li key={chat.id}>
              <Link onClick={onClose} to={`/app/chats/${chat.id}`}>
                <strong>{chat.title}</strong>
                <span>{chat.preview}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="recent-chat-empty" role="status">
          {search
            ? "No matching chats."
            : "Your recent chats will appear here."}
        </p>
      )}
    </section>
  );
}

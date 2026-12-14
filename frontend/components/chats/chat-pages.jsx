// Renders searchable chat threads and their mock conversation view.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Skeleton } from "../ui/skeleton.jsx";
import { TravelAssistant } from "./travel-assistant.jsx";

const stamp = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

export default function ChatPage({
  client = apiClient,
  mode = "conversation",
}) {
  const { chatId } = useParams();
  if (mode === "new") return <TravelAssistant client={client} />;
  if (!chatId) return <ChatList client={client} />;
  return <ChatConversation client={client} chatId={chatId} />;
}

function ChatList({ client }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [undo, setUndo] = useState(null);
  const threadsQuery = useQuery({
    queryKey: ["chat-threads"],
    queryFn: () => client.listChatThreads(),
  });
  const messagesQuery = useQuery({
    queryKey: ["chats"],
    queryFn: () => client.listChats(),
  });
  const threads = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return (threadsQuery.data ?? [])
      .filter((thread) => {
        const preview = (messagesQuery.data ?? [])
          .filter((message) => message.tripId === thread.tripId)
          .map((message) => message.content)
          .join(" ");
        return `${thread.title} ${preview}`.toLocaleLowerCase().includes(term);
      })
      .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt));
  }, [threadsQuery.data, messagesQuery.data, search]);

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["chat-threads"] }),
      queryClient.invalidateQueries({ queryKey: ["chats"] }),
      queryClient.invalidateQueries({
        queryKey: ["app-shell", "recent-chats"],
      }),
    ]);
  const rename = async (thread, title) => {
    if (title.trim() && title.trim() !== thread.title) {
      await client.updateChatThread({
        ...thread,
        title: title.trim(),
        updatedAt: new Date().toISOString(),
      });
      await invalidate();
    }
  };
  const remove = async (thread) => {
    await client.deleteChatThread(thread.id);
    setUndo(thread);
    await invalidate();
  };
  const restore = async () => {
    if (!undo) return;
    await client.updateChatThread(undo);
    setUndo(null);
    await invalidate();
  };

  if (threadsQuery.isPending || messagesQuery.isPending)
    return (
      <main className="chats-page">
        <header>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </header>
        <Skeleton className="chat-list-skeleton" />
      </main>
    );
  if (threadsQuery.isError || messagesQuery.isError)
    return (
      <main className="chats-page">
        <section className="chat-state">
          <h1>Chats aren’t available right now</h1>
          <Button
            onClick={() => {
              void threadsQuery.refetch();
              void messagesQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );

  return (
    <main className="chats-page">
      <header className="chats-page-header">
        <div>
          <span className="trip-eyebrow">Your conversations</span>
          <h1>Chats</h1>
          <p>Find the conversations linked to your trips.</p>
        </div>
        <Link className="ui-button ui-button-primary" to="/app/chats/new">
          <Plus size={16} /> New chat
        </Link>
      </header>
      <label className="chat-search">
        <Search size={16} />
        <Input
          aria-label="Search chats"
          placeholder="Search conversations"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      {undo && (
        <div className="trip-undo-toast" role="status">
          <span>Conversation deleted</span>
          <Button variant="outline" onClick={restore}>
            Undo
          </Button>
          <button
            className="trip-undo-dismiss"
            aria-label="Dismiss undo message"
            onClick={() => setUndo(null)}
          >
            ×
          </button>
        </div>
      )}
      {threads.length ? (
        <div className="chat-thread-list">
          {threads.map((thread) => {
            const latest = [...(messagesQuery.data ?? [])]
              .filter((message) => message.tripId === thread.tripId)
              .sort((first, second) =>
                second.createdAt.localeCompare(first.createdAt),
              )[0];
            return (
              <article className="chat-thread-card" key={thread.id}>
                <Link
                  className="chat-thread-main"
                  to={`/app/chats/${thread.id}`}
                >
                  <span className="chat-thread-icon">
                    <MessageCircle size={18} />
                  </span>
                  <span>
                    <strong>{thread.title}</strong>
                    <small>
                      {latest?.content ?? "Start this conversation"}
                    </small>
                  </span>
                  <time>{stamp(thread.updatedAt)}</time>
                </Link>
                <div className="chat-thread-actions">
                  <Input
                    aria-label={`Rename ${thread.title}`}
                    defaultValue={thread.title}
                    key={thread.title}
                    onBlur={(event) => void rename(thread, event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.currentTarget.blur();
                    }}
                  />
                  <button
                    aria-label={`Delete ${thread.title}`}
                    onClick={() => void remove(thread)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="chat-empty">
          <MessageCircle size={25} />
          <h2>{search ? "No matching conversations" : "No chats yet"}</h2>
          <p>
            {search
              ? "Try a different word or destination."
              : "Start a trip plan and your conversation appears here."}
          </p>
          {!search && (
            <Link className="ui-button ui-button-primary" to="/app/chats/new">
              Start a chat
            </Link>
          )}
        </div>
      )}
    </main>
  );
}

function ChatConversation({ client, chatId }) {
  const threadQuery = useQuery({
    queryKey: ["chat-threads", chatId],
    queryFn: () => client.getChatThread(chatId),
  });
  const messagesQuery = useQuery({
    queryKey: ["chats", chatId],
    queryFn: () => client.listChats(chatId),
  });
  if (threadQuery.isPending || messagesQuery.isPending)
    return (
      <main className="chat-detail-page">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="chat-list-skeleton" />
      </main>
    );
  if (threadQuery.isError || messagesQuery.isError)
    return (
      <main className="chat-detail-page">
        <section className="chat-state">
          <h1>We couldn’t load this conversation</h1>
          <Button
            onClick={() => {
              void threadQuery.refetch();
              void messagesQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );
  if (!threadQuery.data)
    return (
      <main className="chat-detail-page">
        <section className="chat-state">
          <h1>Conversation not found</h1>
          <Link className="ui-button ui-button-outline" to="/app/chats">
            Back to chats
          </Link>
        </section>
      </main>
    );
  return (
    <main className="chat-detail-page">
      <header className="chat-detail-header">
        <Link aria-label="Back to chats" to="/app/chats">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <span className="trip-eyebrow">Trip conversation</span>
          <h1>{threadQuery.data.title}</h1>
        </div>
        <Link
          className="ui-button ui-button-outline"
          to={`/app/trips/${threadQuery.data.tripId}`}
        >
          Open trip
        </Link>
      </header>
      <section
        className="chat-detail-messages"
        aria-label="Conversation messages"
      >
        {messagesQuery.data?.length ? (
          messagesQuery.data.map((item) => (
            <article className={`chat-message is-${item.role}`} key={item.id}>
              {item.role === "assistant" && (
                <span className="trip-chat-avatar">
                  <Sparkles size={14} />
                </span>
              )}
              <ReactMarkdown>{item.content}</ReactMarkdown>
            </article>
          ))
        ) : (
          <div className="chat-empty">
            <MessageCircle size={24} />
            <h2>No messages yet</h2>
          </div>
        )}
      </section>
      <Link className="ui-button ui-button-outline" to="/app/chats/new">
        Ask the assistant
      </Link>
    </main>
  );
}

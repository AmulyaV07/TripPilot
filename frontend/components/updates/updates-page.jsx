// Updates panel: what the watch agents found, with read state.
import { Link } from "react-router-dom";
import { Bell, Check } from "lucide-react";
import {
  useMarkAllUpdatesRead,
  useMarkUpdateRead,
  useUpdates,
} from "../../lib/api/queries.js";
import { demoMode } from "../../lib/api/index.js";
import { Button } from "../ui/button";

export function UpdatesPage() {
  const updates = useUpdates();
  const markOne = useMarkUpdateRead();
  const markAll = useMarkAllUpdatesRead();
  const items = updates.data ?? [];
  const unread = items.filter((update) => !update.read).length;

  return (
    <section className="updates-page">
      <header className="agents-heading">
        <div>
          <h1 className="display-font">Updates</h1>
          <p>
            {demoMode
              ? "Sample watch alerts for the offline preview."
              : "In-app watch alerts, newest first."}
          </p>
        </div>
        <span className="agents-count">
          <Bell aria-hidden="true" /> {unread} unread
        </span>
      </header>

      <div className="updates-actions">
        <Button
          type="button"
          variant="ghost"
          disabled={!unread || markAll.isPending || markOne.isPending}
          onClick={() => markAll.mutate()}
        >
          <Check aria-hidden="true" /> Mark all read
        </Button>
        <Link className="library-link" to="/app/agents">
          Manage agents
        </Link>
      </div>
      {markOne.isError || markAll.isError ? (
        <p className="agents-error" role="alert">
          Could not change the read status. Try again.
        </p>
      ) : null}

      {updates.isLoading ? (
        <p className="agents-muted">Loading updates…</p>
      ) : updates.isError ? (
        <p className="agents-error">
          Could not load updates.{" "}
          <button
            className="library-link"
            type="button"
            onClick={() => void updates.refetch()}
          >
            Try again
          </button>
        </p>
      ) : items.length ? (
        <ul className="updates-list">
          {items.map((update) => (
            <li
              className={`updates-item ${update.read ? "" : "is-unread"}`}
              key={update.id}
            >
              <div>
                <strong>{update.title}</strong>
                <p>{update.body}</p>
                {typeof update.data?.fetchedAt === "string" ? (
                  <p>
                    Open-Meteo ·{" "}
                    {update.data.source === "open-meteo (cached)"
                      ? "Cached forecast"
                      : "Fresh forecast"}
                    {" · "}Retrieved{" "}
                    <time dateTime={update.data.fetchedAt}>
                      {new Date(update.data.fetchedAt).toLocaleString()}
                    </time>
                  </p>
                ) : null}
                <time dateTime={update.createdAt}>
                  {new Date(update.createdAt).toLocaleString()}
                </time>
              </div>
              {update.read ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={markOne.isPending || markAll.isPending}
                  aria-label={`Mark ${update.title} as read`}
                  onClick={() => markOne.mutate(update.id)}
                >
                  <Check aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="agents-muted">No watch alerts yet.</p>
      )}
    </section>
  );
}

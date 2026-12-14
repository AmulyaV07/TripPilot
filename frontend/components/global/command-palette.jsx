// Global search palette (Cmd/Ctrl+K) over real trips and workspace actions.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../../lib/api/index.js";
import { Modal } from "../ui/modal.jsx";
import { Input } from "../ui/input.jsx";

const searchEvent = "trippilot:workspace-search";
export function openWorkspaceSearch() {
  window.dispatchEvent(new Event(searchEvent));
}

const actions = [
  { label: "Plan a trip", to: "/app/plan" },
  { label: "All trips", to: "/app/trips" },
  { label: "Chats", to: "/app/chats" },
  { label: "Saved places", to: "/app/saved" },
  { label: "Inspiration", to: "/app/inspiration" },
  { label: "Watches", to: "/app/agents" },
  { label: "Updates", to: "/app/updates" },
  { label: "Settings", to: "/app/settings/profile" },
];

export default function CommandPalette({ client = apiClient }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [trips, setTrips] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const inputRef = useRef(null);
  const triggerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const show = () => {
      if (inputRef.current) return;
      triggerRef.current = document.activeElement;
      setQuery("");
      setActive(0);
      setLoadFailed(false);
      setOpen(true);
    };
    const handler = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener(searchEvent, show);
    window.addEventListener("keydown", handler);
    return () => {
      window.removeEventListener(searchEvent, show);
      window.removeEventListener("keydown", handler);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    client.listTrips().then(
      (list) => {
        if (!cancelled) setTrips(list);
      },
      () => {
        if (!cancelled) {
          setTrips([]);
          setLoadFailed(true);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [open, client]);

  const term = query.trim().toLocaleLowerCase();
  const results = [
    ...(term
      ? trips
          .filter((trip) =>
            `${trip.title} ${trip.destination?.city ?? ""} ${trip.origin?.city ?? ""}`
              .toLocaleLowerCase()
              .includes(term),
          )
          .map((trip) => ({ label: trip.title, to: `/app/trips/${trip.id}` }))
      : []),
    ...actions.filter((action) =>
      action.label.toLocaleLowerCase().includes(term),
    ),
  ];

  const go = (target) => {
    if (!target) return;
    triggerRef.current = null;
    setOpen(false);
    navigate(target.to);
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) =>
        Math.min(value + 1, Math.max(0, results.length - 1)),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => Math.max(value - 1, 0));
    } else if (event.key === "Enter") {
      go(results[Math.min(active, results.length - 1)]);
    }
  };

  return (
    <Modal
      description="Find a saved trip or jump to a workspace page."
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        triggerRef.current?.focus();
      }}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        inputRef.current?.focus();
      }}
      onOpenChange={setOpen}
      open={open}
      themeClassName="theme-dark"
      title="Search TripPilot"
    >
      <Input
        aria-label="Search trips or pages"
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        placeholder="Search trips or pages"
        ref={inputRef}
        type="search"
        value={query}
      />
      <ul aria-label="Search results" className="workspace-search-results">
        {results.map((item, index) => (
          <li key={item.to}>
            <button
              className={index === active ? "is-active" : ""}
              onClick={() => go(item)}
              type="button"
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
      {loadFailed ? (
        <p role="status">Trips are unavailable. You can still search pages.</p>
      ) : null}
      {!results.length && !loadFailed ? <p role="status">No matches.</p> : null}
    </Modal>
  );
}

// Renders the expandable desktop rail and its workspace navigation.
import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Bell,
  Bookmark,
  Bot,
  BriefcaseBusiness,
  Compass,
  History,
  House,
  MessageCircle,
  MessageCirclePlus,
  // PenLine removed as unused
  Pin,
  Sparkles,
} from "lucide-react";
import Link from "../../lib/link.jsx";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { researchTopics } from "../../lib/research-topics.js";
import { Button } from "../ui/button";
import { BrandMark } from "../ui/brand-mark.jsx";
import { UserMenu } from "../auth/user-menu.jsx";
import { RecentChatsFlyout } from "./recent-chats-flyout.jsx";

const items = [
  { label: "Home", to: "/app", icon: House, end: true },
  { label: "Chats", to: "/app/chats", icon: MessageCircle },
  { label: "Trips", to: "/app/trips", icon: BriefcaseBusiness },
  { label: "Plan", to: "/app/plan", icon: Compass },
  ...researchTopics,
  { label: "Saved", to: "/app/saved", icon: Bookmark },
  { label: "Inspiration", to: "/app/inspiration", icon: Sparkles },

  { label: "Control", to: "/app/control", icon: Activity },
  { label: "Agents", to: "/app/agents", icon: Bot },
  { label: "Updates", to: "/app/updates", icon: Bell },
];

export function AppSidebar({ expanded, onExpandedChange }) {
  const [pinned, setPinned] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const { session } = useAuth();
  const updateExpanded = (next) =>
    onExpandedChange(next || pinned || recentOpen);

  return (
    <aside
      className={`app-sidebar ${expanded ? "is-expanded" : ""} ${pinned ? "is-pinned" : ""}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          updateExpanded(false);
        }
      }}
      onFocus={() => updateExpanded(true)}
      onMouseEnter={() => updateExpanded(true)}
      onMouseLeave={() => updateExpanded(false)}
    >
      <header className="app-sidebar-header">
        <Link
          aria-label="TripPilot home"
          className="app-sidebar-brand"
          href="/app"
        >
          <BrandMark className="app-sidebar-logo" />
          <span className="app-sidebar-label">TripPilot</span>
        </Link>
        <Button
          aria-label={pinned ? "Unpin sidebar" : "Pin sidebar"}
          aria-pressed={pinned}
          className="app-sidebar-pin"
          onClick={() => {
            const next = !pinned;
            setPinned(next);
            onExpandedChange(next);
          }}
          title={pinned ? "Unpin sidebar" : "Pin sidebar"}
          variant="ghost"
        >
          <Pin aria-hidden="true" />
        </Button>
      </header>
      <nav aria-label="Workspace" className="app-sidebar-nav">
        {items.map(({ label, to, icon: Icon, end }) => (
          <div className="app-sidebar-nav-row" key={label}>
            <NavLink
              aria-label={label}
              className={({ isActive }) =>
                `app-sidebar-link ${isActive ? "is-active" : ""}`
              }
              end={end}
              title={label}
              to={to}
            >
              <Icon aria-hidden="true" />
              <span className="app-sidebar-label">{label}</span>
            </NavLink>
            {label === "Chats" ? (
              <Button
                aria-expanded={recentOpen}
                aria-label="Recent chats"
                className="app-recent-toggle"
                onClick={() => {
                  const next = !recentOpen;
                  setRecentOpen(next);
                  onExpandedChange(next || pinned);
                }}
                title="Recent chats"
                variant="ghost"
              >
                <History aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        ))}
      </nav>
      <footer className="app-sidebar-footer">
        <NavLink className="app-new-chat" title="New chat" to="/app/chats/new">
          <MessageCirclePlus aria-hidden="true" />
          <span className="app-sidebar-label">New chat</span>
        </NavLink>
        <div className="app-sidebar-user">
          <UserMenu />
          <span className="app-sidebar-user-copy">
            <strong>{session?.name ?? "Traveler"}</strong>
            <small>{session?.email ?? "Your account"}</small>
          </span>
        </div>
      </footer>
      {recentOpen ? (
        <RecentChatsFlyout
          onClose={() => {
            setRecentOpen(false);
            onExpandedChange(pinned);
          }}
        />
      ) : null}
    </aside>
  );
}

export const appSidebarItems = items;

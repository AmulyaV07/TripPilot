// Shows watch-agent updates and a bell badge equal to the unread count.
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { DropdownMenu as Menu } from "radix-ui";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button";

const POLL_MS = 60_000;

export function NotificationMenu() {
  const navigate = useNavigate();
  const {
    data = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: ["updates"],
    queryFn: () => apiClient.listUpdates(),
    refetchInterval: POLL_MS,
  });
  const { data: preferences } = useQuery({
    queryKey: ["notificationSettings"],
    queryFn: () => apiClient.getNotificationSettings(),
  });
  const unread = data.filter((update) => {
    if (update.read) return false;
    if (update.kind === "flight-price")
      return preferences?.priceAlerts.inApp ?? true;
    if (update.kind === "weather-alert")
      return preferences?.weatherAlerts.inApp ?? true;
    return true;
  });
  const unreadCount = unread.length;
  const openUpdates = () => navigate("/app/updates");

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button
          aria-label={`Updates${unreadCount ? `, ${unreadCount} unread` : ""}`}
          className="app-header-icon app-notification-trigger"
          title="Updates"
          variant="ghost"
        >
          <Bell aria-hidden="true" />
          {unreadCount ? (
            <span className="app-unread-badge">{unreadCount}</span>
          ) : null}
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          aria-label="Updates"
          className="app-notification-menu theme-dark"
          align="end"
          sideOffset={8}
        >
          <header>
            <strong>Updates</strong>
            {unreadCount ? <span>{unreadCount} new</span> : null}
          </header>
          {isPending ? (
            <p className="app-notification-empty">Loading updates…</p>
          ) : isError ? (
            <p className="app-notification-empty">Updates are unavailable.</p>
          ) : unread.length ? (
            <ul>
              {unread.map((update) => (
                <li key={update.id}>
                  <Menu.Item
                    className="app-notification-item is-unread"
                    onSelect={openUpdates}
                  >
                    <span className="app-notification-dot" />
                    <span>
                      <strong>{update.title}</strong>
                      <small>{update.body}</small>
                    </span>
                  </Menu.Item>
                </li>
              ))}
            </ul>
          ) : (
            <p className="app-notification-empty">No unread alerts.</p>
          )}
          <Menu.Item className="app-notification-item" onSelect={openUpdates}>
            <span>
              <strong>View all updates</strong>
            </span>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

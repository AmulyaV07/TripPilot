// Provides the mobile bottom bar and slide-over workspace menu.
import { Dialog } from "radix-ui";
import { NavLink } from "react-router-dom";
import {
  BriefcaseBusiness,
  Compass,
  House,
  Menu,
  MessageCircle,
  Plus,
  X,
} from "lucide-react";
import { appSidebarItems } from "./app-sidebar.jsx";
import { UserMenu } from "../auth/user-menu.jsx";
import { Button } from "../ui/button";

const mobileItems = [
  { label: "Home", to: "/app", icon: House, end: true },
  { label: "Chats", to: "/app/chats", icon: MessageCircle },
  { label: "Trips", to: "/app/trips", icon: BriefcaseBusiness },
  { label: "Plan", to: "/app/plan", icon: Compass },
];

export function MobileNavigation() {
  return (
    <>
      <nav aria-label="Mobile workspace" className="app-mobile-bar">
        {mobileItems.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            aria-label={label}
            className={({ isActive }) =>
              `app-mobile-link ${isActive ? "is-active" : ""}`
            }
            end={end}
            key={label}
            to={to}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
        <MoreMenu />
      </nav>
    </>
  );
}

function MoreMenu() {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          aria-label="More workspace pages"
          className="app-mobile-link"
          type="button"
        >
          <Menu aria-hidden="true" />
          <span>More</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="app-mobile-menu-overlay theme-dark" />
        <Dialog.Content className="app-mobile-menu-sheet theme-dark">
          <header>
            <div>
              <Dialog.Title className="display-font">
                Your workspace
              </Dialog.Title>
              <Dialog.Description className="sr-only">
                Open a workspace page or your account menu.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button aria-label="Close workspace menu" variant="ghost">
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </header>
          <nav aria-label="More workspace pages">
            {appSidebarItems
              .filter(
                ({ label }) =>
                  !mobileItems.some((item) => item.label === label),
              )
              .map(({ label, to, icon: Icon }) => (
                <Dialog.Close asChild key={label}>
                  <NavLink className="app-mobile-sheet-link" to={to}>
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                </Dialog.Close>
              ))}
          </nav>
          <Dialog.Close asChild>
            <NavLink className="app-mobile-sheet-link" to="/app/chats/new">
              <Plus aria-hidden="true" />
              <span>New chat</span>
            </NavLink>
          </Dialog.Close>
          <footer>
            <UserMenu />
            <span>Account</span>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

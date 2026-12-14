// Renders category tabs and the signed-in app header actions.
import { NavLink } from "react-router-dom";
import { Bell, BriefcaseBusiness, Compass, Plane, Search } from "lucide-react";
import { UserMenu } from "../auth/user-menu.jsx";
import { openWorkspaceSearch } from "../global/command-palette.jsx";
import { Button } from "../ui/button.jsx";
import { NotificationMenu } from "./notification-menu.jsx";

const categories = [
  { label: "Plan", to: "/app/plan", icon: Plane, tone: "orange" },
  { label: "Trips", to: "/app/trips", icon: BriefcaseBusiness, tone: "green" },
  { label: "Guides", to: "/app/inspiration", icon: Compass, tone: "blue" },
  { label: "Watches", to: "/app/agents", icon: Bell, tone: "orange" },
];

export function TopNavigation() {
  return (
    <header className="app-top-navigation">
      <nav aria-label="Planning shortcuts" className="app-travel-tabs">
        {categories.map(({ label, to, icon: Icon, tone }) => (
          <NavLink className="app-travel-tab" key={label} to={to}>
            <span className={`app-travel-icon tone-${tone}`}>
              <Icon aria-hidden="true" />
            </span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="app-header-actions">
        <Button
          aria-label="Search TripPilot"
          className="app-header-icon"
          onClick={openWorkspaceSearch}
          variant="ghost"
        >
          <Search aria-hidden="true" />
        </Button>
        <NotificationMenu />
        <UserMenu />
      </div>
    </header>
  );
}

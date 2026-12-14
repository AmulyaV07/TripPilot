// Left navigation for settings pages.
import { NavLink } from "react-router-dom";
const items = [
  ["profile", "Profile"],
  ["preferences", "Preferences"],
  ["assistant", "Assistant"],
  ["personalization", "Personalization"],
  ["account", "Account"],
  ["notifications", "Notifications"],
  ["data", "Data"],
];
export function SettingsNav() {
  return (
    <nav className="settings-nav" aria-label="Settings">
      {items.map(([slug, label]) => (
        <NavLink
          key={slug}
          to={`/app/settings/${slug}`}
          className={({ isActive }) => (isActive ? "is-active" : "")}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

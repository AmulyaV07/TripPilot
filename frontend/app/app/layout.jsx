// Provides the signed-in app shell for each protected workspace route.
import { useState } from "react";
import { AppSidebar } from "../../components/app-shell/app-sidebar.jsx";
import { MobileNavigation } from "../../components/app-shell/mobile-navigation.jsx";
import { TopNavigation } from "../../components/app-shell/top-navigation.jsx";
import OfflineBanner from "../../components/global/offline-banner.jsx";
import CommandPalette from "../../components/global/command-palette.jsx";
import KeyboardShortcuts from "../../components/global/keyboard-shortcuts.jsx";
import { useLocation } from "react-router-dom";

export default function SignedInLayout({ children }) {
  const { pathname } = useLocation();
  const isOnboarding = pathname === "/app/onboarding";
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className={`workspace-shell theme-dark ${expanded ? "sidebar-expanded" : ""} ${isOnboarding ? "onboarding-shell" : ""}`}
    >
      {isOnboarding ? null : (
        <AppSidebar expanded={expanded} onExpandedChange={setExpanded} />
      )}
      <div className="app-main">
        {isOnboarding ? null : <TopNavigation />}
        <div className="app-page-content">{children}</div>
      </div>
      {isOnboarding ? null : <MobileNavigation />}
      <OfflineBanner />
      <CommandPalette />
      <KeyboardShortcuts />
    </div>
  );
}

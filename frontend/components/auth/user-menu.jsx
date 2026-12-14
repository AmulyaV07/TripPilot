// Provides signed-in account actions from the workspace header.
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { DropdownMenu } from "../ui/dropdown-menu";

export function UserMenu() {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const initial = session?.name?.slice(0, 1).toUpperCase() || "T";
  return (
    <DropdownMenu
      trigger={initial}
      triggerLabel={`${session?.name ?? "Traveler"} account menu`}
      triggerClassName="auth-user-trigger"
      themeClassName="theme-dark"
      items={[
        {
          label: "Profile",
          onSelect: () => navigate("/app/settings/profile"),
        },
        {
          label: "Settings",
          onSelect: () => navigate("/app/settings/preferences"),
        },
        {
          label: "Log out",
          onSelect: async () => {
            await signOut();
            navigate("/", { replace: true });
          },
        },
      ]}
    />
  );
}

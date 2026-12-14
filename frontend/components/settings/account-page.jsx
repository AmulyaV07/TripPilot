// Manages the current browser's TripPilot account.
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { SettingsFeedback } from "./settings-feedback.jsx";
import { SettingsNav } from "./settings-nav.jsx";

export default function AccountPage() {
  const { session, changePassword, signOut } = useAuth();
  const navigate = useNavigate();
  const password = useMutation({ mutationFn: changePassword });
  const endSession = useMutation({
    mutationFn: signOut,
    onSuccess: () => navigate("/", { replace: true }),
  });

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    password.mutate(
      {
        currentPassword: fields.get("currentPassword"),
        newPassword: fields.get("newPassword"),
      },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <main className="settings-page">
      <SettingsNav />
      <section className="settings-content">
        <h1>Account</h1>
        <div className="settings-panel">
          <h2>Sign-in email</h2>
          <p>{session?.email}</p>
        </div>
        <form
          className="settings-panel"
          onChange={() => password.reset()}
          onSubmit={submit}
        >
          <h2>Change password</h2>
          <fieldset disabled={password.isPending}>
            <label>
              Current password
              <Input
                autoComplete="current-password"
                name="currentPassword"
                required
                type="password"
              />
            </label>
            <label>
              New password
              <Input
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                name="newPassword"
                required
                type="password"
              />
            </label>
            <Button type="submit">
              {password.isPending ? "Saving…" : "Change password"}
            </Button>
          </fieldset>
          <SettingsFeedback
            action={password}
            success="Password changed."
            failure={password.error?.message}
          />
        </form>
        <div className="settings-panel">
          <h2>Browser session</h2>
          <Button
            variant="outline"
            disabled={endSession.isPending}
            onClick={() => endSession.mutate()}
          >
            {endSession.isPending ? "Signing out…" : "Sign out"}
          </Button>
          <SettingsFeedback
            action={endSession}
            failure="Could not sign out. Try again."
          />
          <Link className="library-link" to="/app/settings/data">
            Manage workspace data
          </Link>
        </div>
      </section>
    </main>
  );
}

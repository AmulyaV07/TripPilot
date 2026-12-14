// Data settings.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDeveloperDetails } from "../../lib/settings/developer-details.js";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Modal } from "../ui/modal.jsx";
import { SettingsNav } from "./settings-nav.jsx";
import { SettingsFeedback } from "./settings-feedback.jsx";
import { useOnboardingStore } from "../../lib/onboarding/store.js";

export default function DataPage({ client = apiClient }) {
  const [cookieOpen, setCookieOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const queryClient = useQueryClient();
  const { showDeveloperDetails, toggleDeveloperDetails } =
    useDeveloperDetails();

  const download = useMutation({
    mutationFn: async () => {
      const data = await client.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "trippilot-data.json";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const remove = useMutation({
    mutationFn: () => client.deleteAllData(),
    onSuccess: async () => {
      setConfirm("");
      useOnboardingStore.getState().reset();
      sessionStorage.removeItem("trippilot.lastRun");
      queryClient.removeQueries({ type: "inactive" });
      await queryClient.invalidateQueries({ type: "active" });
    },
  });
  return (
    <main className="settings-page">
      <SettingsNav />
      <section className="settings-content">
        <h1>Your data</h1>
        <section className="settings-panel">
          <h2>Export</h2>
          <Button
            variant="outline"
            disabled={download.isPending || remove.isPending}
            onClick={() => download.mutate()}
          >
            {download.isPending ? "Preparing download…" : "Export my data"}
          </Button>
          <SettingsFeedback
            action={download}
            success="Download started."
            failure="Could not export your data. Try again."
          />
        </section>
        <form
          className="settings-panel"
          onSubmit={(event) => {
            event.preventDefault();
            if (confirm === "DELETE" && !remove.isPending) remove.mutate();
          }}
        >
          <h2>Delete workspace data</h2>
          <p>
            This permanently removes trip plans, bookings, saved places, and
            watches from your workspace.
          </p>
          <label>
            Type DELETE to confirm
            <Input
              disabled={remove.isPending}
              placeholder="Type DELETE"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          <Button
            variant="outline"
            type="submit"
            disabled={
              confirm !== "DELETE" || remove.isPending || download.isPending
            }
          >
            {remove.isPending ? "Deleting…" : "Delete my data"}
          </Button>
          <SettingsFeedback
            action={remove}
            success="Workspace data deleted."
            failure="Could not delete your data. Try again."
          />
        </form>
        <Button variant="outline" onClick={() => setCookieOpen(true)}>
          Cookie settings
        </Button>
        <div className="settings-divider" />
        <h2>Developer details</h2>
        <p>Show run IDs, timings, and error codes on trip plans.</p>
        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={showDeveloperDetails}
            onChange={toggleDeveloperDetails}
          />
          <span>Show developer details</span>
        </label>
        <Modal
          description="TripPilot uses essential cookies for sign-in and site preferences."
          title="Cookie settings"
          open={cookieOpen}
          onOpenChange={setCookieOpen}
        >
          <Button onClick={() => setCookieOpen(false)}>Done</Button>
        </Modal>
      </section>
    </main>
  );
}

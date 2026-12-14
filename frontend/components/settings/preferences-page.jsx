// Preferences settings.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiClient } from "../../lib/api/index.js";
import { TRANSPORT_MODES, toggleMode } from "../../lib/transport-modes.js";
import "../../app/transport-modes.css";
import { Button } from "../ui/button.jsx";
import { SettingsFeedback, SettingsLoad } from "./settings-feedback.jsx";
import { SettingsNav } from "./settings-nav.jsx";

export default function PreferencesPage({ client = apiClient }) {
  const query = useQuery({
    queryKey: ["preferences"],
    queryFn: () => client.getPreferences(),
  });
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (values) => client.savePreferences(values),
    onSuccess: (values) => queryClient.setQueryData(["preferences"], values),
  });
  const [modes, setModes] = useState(null);
  const selectedModes = modes ?? query.data?.preferredTransportModes ?? [];
  return (
    <main className="settings-page">
      <SettingsNav />
      <section className="settings-content">
        <h1>Preferences</h1>
        <SettingsLoad query={query} />
        <form
          className="settings-panel"
          onSubmit={(event) => {
            event.preventDefault();
            if (query.data)
              save.mutate({
                ...query.data,
                preferredTransportModes: selectedModes,
              });
          }}
        >
          <fieldset disabled={!query.data || save.isPending}>
            <div className="plan-field" role="group" aria-label="Getting there">
              <span>Getting there</span>
              <div className="transport-mode-chips">
                {TRANSPORT_MODES.map((mode) => (
                  <button
                    aria-pressed={selectedModes.includes(mode.id)}
                    className={`transport-mode-chip ${
                      selectedModes.includes(mode.id) ? "is-selected" : ""
                    }`}
                    key={mode.id}
                    onClick={() => {
                      save.reset();
                      setModes(toggleMode(selectedModes, mode.id));
                    }}
                    type="button"
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <small>Default transport choices for new trips.</small>
            </div>
            <Button type="submit">
              {save.isPending ? "Saving…" : "Save preferences"}
            </Button>
          </fieldset>
          <SettingsFeedback action={save} success="Preferences saved." />
        </form>
        <Link to="/app/onboarding" className="ui-button ui-button-outline">
          Edit travel profile
        </Link>
      </section>
    </main>
  );
}

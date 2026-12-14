// Personalization settings.
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { SettingsNav } from "./settings-nav.jsx";
import { SettingsFeedback, SettingsLoad } from "./settings-feedback.jsx";

export default function PersonalizationPage({ client = apiClient }) {
  const query = useQuery({
    queryKey: ["remembered"],
    queryFn: () => client.listRememberedPreferences(),
  });
  const remove = useMutation({
    mutationFn: (id) =>
      id
        ? client.deleteRememberedPreference(id)
        : client.forgetAllRememberedPreferences(),
    onSuccess: () => query.refetch(),
  });
  return (
    <main className="settings-page">
      <SettingsNav />
      <section className="settings-content">
        <h1>Personalization</h1>
        <SettingsLoad query={query} />
        {query.data?.length ? (
          <div className="settings-panel">
            <ul>
              {(query.data ?? []).map((pref) => (
                <li key={pref.id}>
                  {pref.label}: {pref.value}
                  <Button
                    variant="ghost"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(pref.id)}
                  >
                    Remove<span className="sr-only"> {pref.label}</span>
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              variant="outline"
              disabled={remove.isPending}
              onClick={() => remove.mutate(null)}
            >
              Clear remembered preferences
            </Button>
          </div>
        ) : query.data ? (
          <p>No remembered preferences.</p>
        ) : null}
        <SettingsFeedback
          action={remove}
          success="Preferences removed."
          failure="Could not remove preferences. Try again."
        />
      </section>
    </main>
  );
}

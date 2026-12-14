// Notification settings.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { SettingsNav } from "./settings-nav.jsx";
import { SettingsFeedback, SettingsLoad } from "./settings-feedback.jsx";

const rows = [
  ["priceAlerts", "Price alerts"],
  ["weatherAlerts", "Weather alerts"],
];

export default function NotificationsPage({ client = apiClient }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["notificationSettings"],
    queryFn: () => client.getNotificationSettings(),
  });
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    if (query.data) setSettings(query.data);
  }, [query.data]);
  const save = useMutation({
    mutationFn: (values) => client.saveNotificationSettings(values),
    onSuccess: (values) =>
      queryClient.setQueryData(["notificationSettings"], values),
  });
  const toggle = (key) => {
    save.reset();
    setSettings((current) => ({
      ...current,
      [key]: { ...current[key], inApp: !current[key].inApp },
    }));
  };
  return (
    <main className="settings-page">
      <SettingsNav />
      <section className="settings-content">
        <h1>Notifications</h1>
        <SettingsLoad query={query} />
        <div className="settings-panel">
          <h2>Updates menu</h2>
          <p>
            Choose which alerts appear in the bell menu. The Updates page keeps
            your full watch history.
          </p>
          <fieldset disabled={!settings || save.isPending}>
            {rows.map(([key, label]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={settings?.[key]?.inApp ?? false}
                  onChange={() => toggle(key)}
                />
                {label}
              </label>
            ))}
            <Button
              onClick={() =>
                save.mutate({
                  ...settings,
                  updatedAt: new Date().toISOString(),
                })
              }
            >
              {save.isPending ? "Saving…" : "Save notifications"}
            </Button>
          </fieldset>
          <SettingsFeedback
            action={save}
            success="Notification settings saved."
          />
        </div>
      </section>
    </main>
  );
}

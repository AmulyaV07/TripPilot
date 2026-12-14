// Assistant settings.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { SettingsNav } from "./settings-nav.jsx";
import { SettingsFeedback, SettingsLoad } from "./settings-feedback.jsx";

export default function AssistantPage({ client = apiClient }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["assistant"],
    queryFn: () => client.getAssistantSettings(),
  });
  const [name, setName] = useState("");
  useEffect(() => {
    if (query.data) setName(query.data.name);
  }, [query.data]);
  const save = useMutation({
    mutationFn: () =>
      client.saveAssistantSettings({
        ...query.data,
        name: name.trim() || "TripPilot",
        updatedAt: new Date().toISOString(),
      }),
    onSuccess: (values) => queryClient.setQueryData(["assistant"], values),
  });
  return (
    <main className="settings-page">
      <SettingsNav />
      <section className="settings-content">
        <h1>Assistant</h1>
        <SettingsLoad query={query} />
        <form
          className="settings-panel"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          <fieldset disabled={!query.data || save.isPending}>
            <label>
              Assistant name
              <Input
                maxLength={60}
                value={name}
                onChange={(e) => {
                  save.reset();
                  setName(e.target.value);
                }}
              />
            </label>
            <p>This name appears on your workspace home.</p>
            <Button type="submit">
              {save.isPending ? "Saving…" : "Save assistant name"}
            </Button>
          </fieldset>
          <SettingsFeedback action={save} success="Assistant name saved." />
        </form>
      </section>
    </main>
  );
}

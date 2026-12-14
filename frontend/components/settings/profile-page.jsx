// Profile settings.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { SettingsNav } from "./settings-nav.jsx";
import { SettingsFeedback, SettingsLoad } from "./settings-feedback.jsx";

export default function ProfilePage({ client = apiClient }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["profile"],
    queryFn: () => client.getProfile(),
  });
  const [name, setName] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [workAddress, setWorkAddress] = useState("");
  useEffect(() => {
    if (query.data) {
      setName(query.data.name ?? "");
      setHomeCity(query.data.homeCity ?? "");
      setHomeAddress(query.data.homeAddress ?? "");
      setWorkAddress(query.data.workAddress ?? "");
    }
  }, [query.data]);
  const save = useMutation({
    mutationFn: (values) => client.saveProfile(values),
    onSuccess: (values) => queryClient.setQueryData(["profile"], values),
  });
  return (
    <main className="settings-page">
      <SettingsNav />
      <section className="settings-content">
        <h1>Profile</h1>
        <SettingsLoad query={query} />
        <form
          className="settings-panel"
          onChange={() => save.reset()}
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate({
              ...query.data,
              name: name.trim() || "Traveler",
              homeCity: homeCity.trim(),
              homeAddress: homeAddress.trim(),
              workAddress: workAddress.trim(),
              updatedAt: new Date().toISOString(),
            });
          }}
        >
          <fieldset disabled={!query.data || save.isPending}>
            <label>
              Name
              <Input
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Home city
              <Input
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
              />
            </label>
            <label>
              Home neighborhood
              <Input
                value={homeAddress}
                onChange={(e) => setHomeAddress(e.target.value)}
              />
            </label>
            <label>
              Work neighborhood
              <Input
                value={workAddress}
                onChange={(e) => setWorkAddress(e.target.value)}
              />
            </label>
            <Button type="submit">
              {save.isPending ? "Saving…" : "Save profile"}
            </Button>
          </fieldset>
          <SettingsFeedback action={save} success="Profile saved." />
        </form>
      </section>
    </main>
  );
}

// Edits travel preferences that override the user's defaults for one trip.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, SlidersHorizontal } from "lucide-react";
import { tripPreferenceSchema } from "@trippilot/shared/schemas";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Skeleton } from "../ui/skeleton.jsx";

const choices = {
  pace: ["relaxed", "balanced", "full"],
  budgetLevel: ["economy", "balanced", "premium"],
  dietary: ["Vegetarian", "Vegan", "Pescatarian", "No restrictions"],
  avoid: ["Crowds", "Long drives", "Early starts", "Stairs"],
};
const titleCase = (value) => value[0].toUpperCase() + value.slice(1);

export default function TripPreferencesPage({ client = apiClient }) {
  const { tripId = "" } = useParams();
  const tripQuery = useQuery({
    queryKey: ["trips", tripId],
    queryFn: () => client.getTrip(tripId),
  });
  const preferencesQuery = useQuery({
    queryKey: ["trip-preferences", tripId],
    queryFn: () => client.getTripPreferences(tripId),
  });
  const [form, setForm] = useState({
    pace: "",
    budgetLevel: "",
    dietary: [],
    avoid: [],
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    const value = preferencesQuery.data;
    if (value)
      setForm({
        pace: value.pace ?? "",
        budgetLevel: value.budgetLevel ?? "",
        dietary: value.dietary ?? [],
        avoid: value.avoid ?? [],
      });
  }, [preferencesQuery.data]);

  if (tripQuery.isPending || preferencesQuery.isPending)
    return (
      <main className="trip-preferences-page">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="trip-preferences-skeleton" />
      </main>
    );
  if (tripQuery.isError || preferencesQuery.isError)
    return (
      <main className="trip-preferences-page">
        <section className="trip-preferences-state">
          <h1>Preferences unavailable</h1>
          <p>We couldn’t load this trip’s preferences.</p>
          <Button
            onClick={() => {
              void tripQuery.refetch();
              void preferencesQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );
  if (!tripQuery.data)
    return (
      <main className="trip-preferences-page">
        <section className="trip-preferences-state">
          <h1>Trip not found</h1>
          <Link className="ui-button ui-button-outline" to="/app/trips">
            Back to trips
          </Link>
        </section>
      </main>
    );

  const toggle = (key, value) =>
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((entry) => entry !== value)
        : [...current[key], value],
    }));
  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const parsed = tripPreferenceSchema.parse({
        ...form,
        pace: form.pace || undefined,
        budgetLevel: form.budgetLevel || undefined,
        tripId,
        updatedAt: new Date().toISOString(),
      });
      await client.saveTripPreferences(parsed);
      await preferencesQuery.refetch();
      setSaved(true);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Could not save preferences.",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <main className="trip-preferences-page">
      <header className="trip-preferences-header">
        <div>
          <Link to={`/app/trips/${tripId}`}>
            <ArrowLeft size={15} /> {tripQuery.data.title}
          </Link>
          <span className="trip-eyebrow">TRIP SETTINGS</span>
          <h1>Preferences</h1>
          <p>Keep your travel preferences with this trip.</p>
        </div>
        <span className="trip-preferences-icon">
          <SlidersHorizontal size={20} />
        </span>
      </header>
      <form
        className="trip-preferences-form"
        onChange={() => setSaved(false)}
        onSubmit={submit}
      >
        <section className="trip-preference-section">
          <h2>Travel pace</h2>
          <p>How much do you want to fit into each day?</p>
          <div className="trip-preference-options">
            {choices.pace.map((value) => (
              <label
                key={value}
                className={form.pace === value ? "is-selected" : ""}
              >
                <input
                  type="radio"
                  name="pace"
                  value={value}
                  checked={form.pace === value}
                  onChange={() =>
                    setForm((current) => ({ ...current, pace: value }))
                  }
                />
                {titleCase(value)}
              </label>
            ))}
          </div>
        </section>
        <section className="trip-preference-section">
          <h2>Food</h2>
          <div className="trip-preference-options">
            {choices.dietary.map((value) => (
              <label
                key={value}
                className={form.dietary.includes(value) ? "is-selected" : ""}
              >
                <input
                  type="checkbox"
                  checked={form.dietary.includes(value)}
                  onChange={() => toggle("dietary", value)}
                />
                {value}
              </label>
            ))}
          </div>
        </section>
        <section className="trip-preference-section">
          <h2>Budget style</h2>
          <div className="trip-preference-options">
            {choices.budgetLevel.map((value) => (
              <label
                key={value}
                className={form.budgetLevel === value ? "is-selected" : ""}
              >
                <input
                  type="radio"
                  name="budgetLevel"
                  value={value}
                  checked={form.budgetLevel === value}
                  onChange={() =>
                    setForm((current) => ({ ...current, budgetLevel: value }))
                  }
                />
                {titleCase(value)}
              </label>
            ))}
          </div>
        </section>
        <section className="trip-preference-section">
          <h2>Things to avoid</h2>
          <div className="trip-preference-options">
            {choices.avoid.map((value) => (
              <label
                key={value}
                className={form.avoid.includes(value) ? "is-selected" : ""}
              >
                <input
                  type="checkbox"
                  checked={form.avoid.includes(value)}
                  onChange={() => toggle("avoid", value)}
                />
                {value}
              </label>
            ))}
          </div>
        </section>
        <footer className="trip-preferences-footer">
          {saveError && <p role="alert">{saveError}</p>}
          {saved && (
            <p role="status">
              <Check size={15} /> Preferences saved for this trip.
            </p>
          )}
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save preferences"}
          </Button>
        </footer>
      </form>
    </main>
  );
}

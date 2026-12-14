// Provides a focused sidebar page for each on-demand travel search.
import { useState } from "react";
import { apiClient } from "../../lib/api/index.js";
import { AssistantResults } from "../chats/assistant-results.jsx";
import { Button } from "../ui/button.jsx";

const instructions = {
  attractions: "Look up attractions and see where they are on the map.",
  food: "Local dishes, dining areas and typical prices for your destination.",
  weather: "Check the daily forecast for the dates you’ll be there.",
  stay: "Listed hotels with estimated nightly rates.",
};
const dateFromToday = (days) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

export default function ResearchPage({ topic, client = apiClient }) {
  const { kind, label, prompt } = topic;
  const [city, setCity] = useState(
    () => localStorage.getItem("trippilot:destination") ?? "",
  );
  const [result, setResult] = useState(null);
  const [problem, setProblem] = useState(null);
  const [pending, setPending] = useState(false);
  const weather = kind === "weather";
  const stay = kind === "stay";
  const ready = typeof client.runResearch === "function";

  const lookup = async (query) => {
    if (pending) return;
    setResult(null);
    setProblem(null);
    setPending(true);
    try {
      setResult(await client.runResearch(query));
    } catch (error) {
      setProblem({
        message: error.message,
        choices: error.choices ?? [],
        query,
      });
    } finally {
      setPending(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void lookup({
      kind,
      destination: { city: city.trim() },
      ...(weather || stay
        ? { startDate: data.get("start"), endDate: data.get("end") }
        : {}),
      ...(stay ? { travelers: Number(data.get("travelers")) } : {}),
    });
  };

  return (
    <main className="agents-page">
      <header className="agents-heading">
        <div>
          <h1 className="display-font">{label}</h1>
          <p>{instructions[kind]}</p>
        </div>
      </header>
      {!ready ? (
        <p>Open TripPilot with its live backend to search a destination.</p>
      ) : (
        <div className="agents-split">
          <form className="agents-form" onSubmit={submit} aria-label={prompt}>
            <label>
              Destination city
              <input
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="City, state or country"
                minLength={2}
                maxLength={300}
                required
              />
            </label>
            {weather || stay ? (
              <>
                <label>
                  {stay ? "Check-in" : "First day"}
                  <input
                    name="start"
                    type="date"
                    defaultValue={weather ? dateFromToday(0) : undefined}
                    required
                  />
                </label>
                <label>
                  {stay ? "Checkout" : "Last day"}
                  <input
                    name="end"
                    type="date"
                    defaultValue={weather ? dateFromToday(6) : undefined}
                    required
                  />
                </label>
              </>
            ) : null}
            {stay ? (
              <label>
                Travelers
                <input
                  name="travelers"
                  type="number"
                  min="1"
                  max="12"
                  defaultValue="1"
                  required
                />
              </label>
            ) : null}
            <Button type="submit" disabled={pending || city.trim().length < 2}>
              {pending ? "Searching…" : prompt}
            </Button>
          </form>
          <section className="agents-panel" aria-label="Research results">
            {pending ? <p role="status">Looking up {city}…</p> : null}
            {problem ? (
              <>
                <p role="alert">{problem.message}</p>
                {problem.choices.length ? (
                  <div className="agents-actions" aria-label="Location choices">
                    {problem.choices.map((choice) => (
                      <Button
                        key={choice}
                        variant="outline"
                        onClick={() => {
                          setCity(choice);
                          void lookup({
                            ...problem.query,
                            destination: { city: choice },
                          });
                        }}
                      >
                        {choice}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
            {result ? (
              <>
                <h2>{result.location.displayName}</h2>
                <AssistantResults result={result} client={client} />
              </>
            ) : null}
            {!pending && !problem && !result ? (
              <p className="agents-muted">
                Choose a destination to see results.
              </p>
            ) : null}
          </section>
        </div>
      )}
    </main>
  );
}

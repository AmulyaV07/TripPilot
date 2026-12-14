// Agent Control Center and specialist views, read from a saved LangGraph run.
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "../../lib/api/index.js";
import {
  itineraryCostLabel,
  itineraryTimeLabel,
} from "../../lib/itinerary-display.js";
import { LocalGuide } from "../trips/local-guide.jsx";
import { AGENT_META, classify, stageIo } from "./agent-meta.js";
import "../../app/control.css";
import "../../app/trip-events.css";

const VIEWS = [
  ["control", "Execution trace"],
  ["transport", "Transport"],
  ["budget", "Budget"],
  ["schedule", "Route & schedule"],
  ["events", "Events & experiences"],
  ["critic", "Validation"],
];
const money = (value) => `₹${Math.round(value ?? 0).toLocaleString("en-IN")}`;
const hours = (minutes) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

const Json = ({ label, value }) =>
  value ? (
    <details>
      <summary>{label}</summary>
      <pre>
        {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
      </pre>
    </details>
  ) : null;

function Trace({ stages }) {
  return (
    <ol className="control-trace">
      {stages.map((record) => {
        const data = record.data ?? {};
        const { input, output } = stageIo(record.stage, data);
        const source = data.agents?.[record.stage]?.data?.source;
        return (
          <li key={record.seq} className={`is-${record.status}`}>
            <header>
              <strong>{record.stage}</strong>
              <span className="control-badge">{record.status}</span>
              <span>{record.durationMs} ms</span>
            </header>
            <p>
              {AGENT_META[record.stage]?.role} · {classify(record.stage, data)}
            </p>
            {record.summary ? <p>{record.summary}</p> : null}
            {source ? <p>Source: {source}</p> : null}
            {record.errors?.length ? (
              <p role="alert">
                {record.errors.map((error) => error.message).join("; ")}
              </p>
            ) : null}
            <Json label="Input" value={input} />
            <Json label="Output" value={output} />
          </li>
        );
      })}
    </ol>
  );
}

function Transport({ data }) {
  const options = data.agents?.transport?.data?.options ?? [];
  const chosen = data.budget?.breakdown?.selected.transportId;
  const travelers = data.request?.travelers ?? 1;
  return (
    <>
      <p>
        Fare-table estimates, not live quotes. Return is assumed equal to the
        outbound fare.
      </p>
      <table className="control-table">
        <thead>
          <tr>
            <th>Option</th>
            <th>Time each way</th>
            <th>Round trip, {travelers} traveller(s)</th>
          </tr>
        </thead>
        <tbody>
          {options.map((option) => (
            <tr
              key={option.id}
              className={option.id === chosen ? "is-chosen" : ""}
            >
              <td>
                {option.name}
                {option.id === chosen ? " (selected)" : ""}
              </td>
              <td>{hours(option.durationMinutes)}</td>
              <td>{money(option.pricePerTraveler * travelers * 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// Savings are recomputed from the same options the budget specialist saw.
function savings(data) {
  const breakdown = data.budget?.breakdown;
  if (!breakdown) return [];
  const tips = [];
  const stays = data.agents?.stay?.data?.stays ?? [];
  const chosenStay = stays.find((s) => s.id === breakdown.selected.stayId);
  const cheapStay = [...stays].sort(
    (a, b) => a.perNightEstimate - b.perNightEstimate,
  )[0];
  if (chosenStay && cheapStay.perNightEstimate < chosenStay.perNightEstimate)
    tips.push(
      `${cheapStay.name} saves about ${money((chosenStay.perNightEstimate - cheapStay.perNightEstimate) * breakdown.nights)}.`,
    );
  const options = data.agents?.transport?.data?.options ?? [];
  const chosen = options.find((o) => o.id === breakdown.selected.transportId);
  const cheap = [...options].sort(
    (a, b) => a.pricePerTraveler - b.pricePerTraveler,
  )[0];
  if (chosen && cheap.pricePerTraveler < chosen.pricePerTraveler)
    tips.push(
      `${cheap.name} saves about ${money((chosen.pricePerTraveler - cheap.pricePerTraveler) * breakdown.travelers * 2)} but takes ${hours(cheap.durationMinutes)} each way.`,
    );
  return tips;
}

function Budget({ data }) {
  const breakdown = data.budget?.breakdown;
  if (!breakdown) return <p>No budget was calculated for this run.</p>;
  const tips = savings(data);
  return (
    <>
      <table className="control-table">
        <tbody>
          {Object.entries(breakdown.lines).map(([name, value]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{money(value)}</td>
            </tr>
          ))}
          <tr>
            <td>10% contingency</td>
            <td>{money(breakdown.buffer)}</td>
          </tr>
          <tr className="is-chosen">
            <td>Estimated total</td>
            <td>
              {money(breakdown.total)} of {money(breakdown.budget)}
            </td>
          </tr>
        </tbody>
      </table>
      <h3>Ways to save</h3>
      {tips.length ? (
        <ul>
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      ) : (
        <p>The selected options are already the cheapest offered.</p>
      )}
    </>
  );
}

function Schedule({ data }) {
  const itinerary = data.final?.itinerary;
  if (!itinerary) return <p>This run did not produce an itinerary.</p>;
  return itinerary.days.map((day, index) => (
    <section key={day.date}>
      <h3>
        Day {index + 1} · {day.date}
      </h3>
      <table className="control-table">
        <tbody>
          {day.items.map((item) => (
            <tr key={item.id}>
              <td>{itineraryTimeLabel(item)}</td>
              <td>{item.title}</td>
              <td>{itineraryCostLabel(item, itinerary.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  ));
}

function Events({ data }) {
  const guide = data.final?.guide ?? data.agents?.food?.data?.guide;
  return (
    <>
      <p>
        No date-verified event listings are connected, so nothing below is
        presented as a scheduled event.
      </p>
      {guide ? <LocalGuide guide={guide} sections={["events"]} /> : null}
    </>
  );
}

function Validation({ data }) {
  const critic = data.critic;
  if (!critic) return <p>This run stopped before validation.</p>;
  const checks =
    "Known entities, chronology and overlaps, duplicate visits, trip dates, budget, transport and stay coverage, feasible mode, and rain conflicts.";
  return (
    <>
      <h3>{critic.passed ? "Passed" : "Rejected"}</h3>
      <p>Checks run: {checks}</p>
      <ul>
        {[...critic.violations, ...critic.warnings].map((entry, index) => (
          <li key={index}>
            {entry.code}: {entry.message}
          </li>
        ))}
      </ul>
      {data.final?.sources ? (
        <>
          <h3>Data reliability</h3>
          <ul>
            {Object.entries(data.final.sources).map(([name, source]) => (
              <li key={name}>
                {name}: {source}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

const panels = {
  transport: Transport,
  budget: Budget,
  schedule: Schedule,
  events: Events,
  critic: Validation,
};

export default function ControlPage({ client = apiClient }) {
  const [params, setParams] = useSearchParams();
  const view = panels[params.get("view")] ? params.get("view") : "control";
  const runsQuery = useQuery({
    queryKey: ["control-runs"],
    queryFn: async () =>
      client.listStages
        ? (await client.request("/api/trips")).runs.sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt),
          )
        : [],
  });
  const runs = runsQuery.data ?? [];
  const run =
    runs.find((entry) => entry.runId === params.get("run")) ?? runs[0];
  const stagesQuery = useQuery({
    queryKey: ["control-stages", run?.runId],
    queryFn: () => client.listStages(run.runId),
    enabled: Boolean(run),
    refetchInterval: run?.status === "running" ? 2000 : false,
  });
  const stages = stagesQuery.data ?? [];
  const data = [...stages].reverse().find((stage) => stage.data)?.data ?? {};
  const Panel = panels[view];
  const set = (key, value) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next);
  };

  return (
    <main className="control-page">
      <h1 className="display-font">Agent Control Center</h1>
      <p>Everything here comes from the saved record of a real planning run.</p>
      <nav className="control-tabs" aria-label="Specialist views">
        {VIEWS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => set("view", id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {run ? (
        <label className="control-run">
          Trip
          <select
            value={run.runId}
            onChange={(e) => set("run", e.target.value)}
          >
            {runs.map((entry) => (
              <option key={entry.runId} value={entry.runId}>
                {entry.request.origin.city} → {entry.request.destination.city} ·{" "}
                {entry.request.departureDate} · {entry.status}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {runsQuery.isError || stagesQuery.isError ? (
        <p role="alert">
          Could not load the run. Check that the backend is running.
        </p>
      ) : !run ? (
        <p>
          {runsQuery.isPending ? "Loading…" : "No runs yet. "}
          <Link to="/app/plan">Plan a trip</Link> to see the specialists work.
        </p>
      ) : Panel ? (
        <Panel data={data} />
      ) : (
        <Trace stages={stages} />
      )}
    </main>
  );
}

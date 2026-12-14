// Displays source-backed research results and lets travelers use them.
import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "../ui/button.jsx";
import { LocalGuide } from "../trips/local-guide.jsx";

const Map = lazy(() => import("../trips/trip-map.jsx"));
const noDayLabels = {};
const sourceLabel = (source) =>
  ({
    fixtures: "Local catalogue",
    "open-meteo": "Open-Meteo",
    "open-meteo (cached)": "Open-Meteo (cached)",
  })[source] ?? source;

export function AssistantResults({ result, client }) {
  const { kind, location, data, durationMs } = result;
  const [selected, setSelected] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [saved, setSaved] = useState([]);
  const [saving, setSaving] = useState(null);
  const [feedback, setFeedback] = useState("");
  const queries = useQueryClient();
  const places = data.places ?? data.mappedStays ?? [];
  const days = data.days ?? [];
  const save = async (place) => {
    setSaving(place.id);
    setFeedback("");
    try {
      await client.saveItem({ ...place, savedAt: new Date().toISOString() });
      setSaved((ids) => [...ids, place.id]);
      await queries.invalidateQueries({ queryKey: ["saved"] });
      setFeedback(`Saved ${place.name}.`);
    } catch {
      setFeedback("Couldn’t save the place. Try again.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="assistant-results">
      <p className="agents-meta">
        City lookup by {sourceLabel(location.source)} · {durationMs} ms
        {data.source
          ? ` · ${kind === "weather" && data.source === "fixtures" ? "Sample forecast" : sourceLabel(data.source)}`
          : ""}
      </p>
      {days.length ? (
        <ul className="agents-results">
          {days.map((day) => (
            <li key={day.date}>
              <strong>
                <time dateTime={day.date}>{day.date}</time>
              </strong>
              <span>
                {day.summary} · {day.minC}°C to {day.maxC}°C ·{" "}
                {day.precipitationMm} mm precipitation
              </span>
            </li>
          ))}
        </ul>
      ) : kind === "weather" ? (
        <p>
          No forecast readings for those dates
          {data.forecastWindow
            ? `. Coverage ends ${data.forecastWindow.to}`
            : ""}
          .
        </p>
      ) : null}
      {data.stays?.length ? (
        <ul className="agents-results" aria-label="Generic lodging estimates">
          {data.stays.map((stay) => (
            <li key={stay.id}>
              <strong>{stay.name}</strong>
              <span>
                {new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: stay.currency,
                }).format(stay.perNightEstimate)}{" "}
                per night estimate · {sourceLabel(stay.source)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {data.guide ? (
        <LocalGuide guide={data.guide} sections={["food"]} />
      ) : null}
      {places.length ? (
        <>
          {kind === "stay" ? (
            <p>Check rates and availability with the property.</p>
          ) : null}
          <ul className="agents-results">
            {places.map((place) => (
              <li key={place.id} className="assistant-result-place">
                <div>
                  <strong>{place.name}</strong>
                  {place.description ? <span>{place.description}</span> : null}
                  {place.sourceUrl ? (
                    <a href={place.sourceUrl} target="_blank" rel="noreferrer">
                      {sourceLabel(place.source) ?? "Place source"}
                    </a>
                  ) : null}
                </div>
                <div className="agents-actions">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelected(place.id);
                      setMapOpen(true);
                    }}
                  >
                    Map
                  </Button>
                  <Button
                    variant="outline"
                    disabled={saving !== null || saved.includes(place.id)}
                    onClick={() => void save(place)}
                  >
                    {saved.includes(place.id)
                      ? "Saved"
                      : saving === place.id
                        ? "Saving…"
                        : "Save"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {feedback ? <p role="status">{feedback}</p> : null}
          {mapOpen ? (
            <>
              <Button variant="outline" onClick={() => setMapOpen(false)}>
                Hide map
              </Button>
              <div className="trip-map-frame">
                <Suspense fallback={<p role="status">Loading map…</p>}>
                  <Map
                    places={places}
                    activeId={selected}
                    onSelect={setSelected}
                    dayByPlace={noDayLabels}
                    layers="dark"
                  />
                </Suspense>
              </div>
            </>
          ) : null}
        </>
      ) : kind !== "weather" && !data.stays?.length && !data.guide ? (
        <p>No results were returned for this city.</p>
      ) : null}
      <div className="agents-actions">
        <Link
          className="ui-button ui-button-outline"
          to={`/app/plan?${new URLSearchParams({ destination: location.displayName })}`}
        >
          Plan a trip here
        </Link>
        {kind === "weather" && days.length ? (
          <Link
            className="ui-button ui-button-outline"
            to={`/app/agents?${new URLSearchParams({ city: location.displayName, from: days[0].date, to: days.at(-1).date })}`}
          >
            Set a rain watch
          </Link>
        ) : null}
      </div>
    </div>
  );
}

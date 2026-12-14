// Agents screen: create watch agents, pause or delete them, and read results.
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bot, Pause, Play, Trash2 } from "lucide-react";
import {
  useCreateWatch,
  useDeleteWatch,
  useSetWatchStatus,
  useWatchResults,
  useWatchCapabilities,
  useWatchChecks,
  useWatches,
} from "../../lib/api/queries.js";
import { Button } from "../ui/button";
import { demoMode } from "../../lib/api/index.js";

const kindLabels = {
  "flight-price": "Flight price",
  "weather-alert": "Rain alert",
  "new-places": "New places",
};

const dayFromNow = (days) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const scheduleLabel = (watch) =>
  watch.intervalMinutes
    ? `Every ${watch.intervalMinutes} min (development)`
    : watch.schedule === "weekly"
      ? "Weekly"
      : "Daily";

function targetFor(form) {
  if (form.kind === "flight-price") {
    return {
      type: "flight-price",
      origin: { city: form.origin },
      destination: { city: form.destination },
      date: form.date,
      travelers: Number(form.travelers),
    };
  }
  if (form.kind === "weather-alert") {
    return {
      type: "weather-alert",
      place: { city: form.city },
      startDate: form.startDate,
      endDate: form.endDate,
    };
  }
  return {
    type: "new-places",
    place: { city: form.city },
  };
}

const checkLabels = {
  clear: "No qualifying rain",
  rain: "Rain forecast",
  waiting: "Awaiting forecast coverage",
  expired: "Dates passed",
  error: "Provider unavailable",
};

const timestamp = (value) => new Date(value).toLocaleString();

function WatchResults({ watchId, refreshing }) {
  const results = useWatchResults(watchId, refreshing);
  const checks = useWatchChecks(watchId, refreshing);
  return (
    <div className="agents-detail">
      <h3>Scan history</h3>
      {checks.isLoading ? <p className="agents-muted">Loading scans…</p> : null}
      {checks.isError ? (
        <p className="agents-error">Scans could not be loaded.</p>
      ) : null}
      {checks.data?.length === 0 ? (
        <p className="agents-muted">No recorded scans.</p>
      ) : null}
      {checks.data?.length ? (
        <ol className="agents-results">
          {checks.data.map((check) => (
            <li key={check.id}>
              <strong>{checkLabels[check.outcome]}</strong>
              <span>{check.message}</span>
              <span>
                Checked{" "}
                <time dateTime={check.checkedAt}>
                  {timestamp(check.checkedAt)}
                </time>
              </span>
              {check.source ? (
                <>
                  <span>
                    Open-Meteo ·{" "}
                    {check.source.endsWith("(cached)")
                      ? "Cached forecast"
                      : "Fresh forecast"}
                    {" · "}Retrieved{" "}
                    <time dateTime={check.fetchedAt}>
                      {timestamp(check.fetchedAt)}
                    </time>
                  </span>
                  <span>
                    Forecast window {check.forecastStart} to {check.forecastEnd}{" "}
                    (destination dates)
                  </span>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      <h3>Alerts</h3>
      {results.isLoading ? (
        <p className="agents-muted">Loading alerts…</p>
      ) : null}
      {results.isError ? (
        <p className="agents-error">Alerts could not be loaded.</p>
      ) : null}
      {results.data?.length === 0 ? (
        <p className="agents-muted">No alerts for this watch.</p>
      ) : null}
      {results.data?.length ? (
        <ul className="agents-results">
          {results.data.map((update) => (
            <li key={update.id}>
              <strong>{update.title}</strong>
              <span>{update.body}</span>
              <time dateTime={update.createdAt}>
                {timestamp(update.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function AgentsPage() {
  const [params] = useSearchParams();
  const watches = useWatches();
  const capabilities = useWatchCapabilities();
  const server = capabilities.data;
  const pollSeconds = (server?.tickMs ?? 0) / 1000;
  const createWatch = useCreateWatch();
  const setStatus = useSetWatchStatus();
  const removeWatch = useDeleteWatch();
  const [openId, setOpenId] = useState(null);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    kind: "weather-alert",
    schedule: "daily",
    label: "",
    origin: "",
    destination: "",
    date: dayFromNow(7),
    travelers: "1",
    city: params.get("city")?.slice(0, 100) ?? "",
    startDate: params.get("from") ?? dayFromNow(1),
    endDate: params.get("to") ?? dayFromNow(3),
  });

  const field = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    try {
      await createWatch.mutateAsync({
        kind: form.kind,
        schedule: form.schedule,
        ...(form.label.trim() ? { label: form.label.trim() } : {}),
        target: targetFor(form),
      });
      setMessage(
        demoMode
          ? "Demo watch saved in this browser."
          : "Watch saved. Scan history will show when it runs.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error && error.name !== "ZodError"
          ? error.message
          : "The watch could not be created. Check the city and dates.",
      );
    }
  };

  return (
    <section className="agents-page">
      <header className="agents-heading">
        <div>
          <h1 className="display-font">Agents</h1>
          <p>
            {demoMode
              ? "Try the watch controls in this browser preview. Live rain scans run on the local TripPilot server."
              : "Check destination rain forecasts. Alerts appear in Updates and the notification bell."}
          </p>
        </div>
        <span className="agents-count">
          <Bot aria-hidden="true" />{" "}
          {watches.data?.filter(
            (watch) =>
              watch.status === "active" &&
              (demoMode || server?.weatherAvailable),
          ).length ?? 0}{" "}
          {demoMode ? "sample watches" : "active"}
        </span>
      </header>

      <div className="agents-split">
        <form className="agents-form" onSubmit={submit}>
          <h2>{demoMode ? "Sample watch" : "New rain watch"}</h2>
          {demoMode ? (
            <label>
              Type
              <select {...field("kind")}>
                {Object.entries(kindLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {!demoMode ? (
            <p className="agents-muted">
              Rain tracking uses live forecasts. Flight price and new-place
              trackers are available in the sample preview.
            </p>
          ) : null}

          {!demoMode ? (
            <p className="agents-muted">
              {capabilities.isError ? "Could not load watch settings." : null}
              {capabilities.isLoading ? "Loading watch settings…" : null}
              {server && !server.weatherAvailable
                ? "Live weather is disabled on this server."
                : null}
              {server?.weatherAvailable && !server.schedulerEnabled
                ? "The background scheduler is disabled on this server."
                : null}
              {server?.weatherAvailable && server.schedulerEnabled
                ? `Alerts are sent for forecast precipitation above ${server.rainThresholdMm} mm per trip day within Open-Meteo’s 16-day forecast window.`
                : null}
            </p>
          ) : null}

          {form.kind === "flight-price" ? (
            <>
              <label>
                From
                <input {...field("origin")} required maxLength={100} />
              </label>
              <label>
                To
                <input {...field("destination")} required maxLength={100} />
              </label>
              <label>
                Flight date
                <input type="date" {...field("date")} required />
              </label>
              <label>
                Travellers
                <input type="number" min="1" max="12" {...field("travelers")} />
              </label>
            </>
          ) : null}

          {form.kind !== "flight-price" ? (
            <label>
              City
              <input
                {...field("city")}
                required
                minLength={2}
                maxLength={100}
                placeholder="e.g. Jaipur, Rajasthan, India"
              />
            </label>
          ) : null}

          {form.kind === "weather-alert" ? (
            <>
              <label>
                First day
                <input type="date" {...field("startDate")} required />
              </label>
              <label>
                Last day
                <input type="date" {...field("endDate")} required />
              </label>
            </>
          ) : null}

          <label>
            Name (optional)
            <input
              {...field("label")}
              maxLength={80}
              placeholder="e.g. Rain during my trip"
            />
          </label>

          <label>
            Check
            <select {...field("schedule")}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </label>

          <Button
            type="submit"
            disabled={
              createWatch.isPending || (!demoMode && !server?.weatherAvailable)
            }
          >
            {createWatch.isPending ? "Creating…" : "Create watch"}
          </Button>
          {message ? (
            <p className="agents-note" role="status">
              {message}
            </p>
          ) : null}
        </form>

        <div className="agents-panel">
          <h2>Watching</h2>
          {!demoMode ? (
            <p className="agents-meta">
              Location lookup by Open-Meteo Geocoding or the local city
              catalogue.
            </p>
          ) : null}
          {server?.weatherAvailable && server.schedulerEnabled ? (
            <p className="agents-muted">
              The backend looks for due watches every {pollSeconds}{" "}
              {pollSeconds === 1 ? "second" : "seconds"} while it runs.{" "}
              {server.persistent
                ? "Watches and scan history are stored in PostgreSQL."
                : "Watches and scan history are lost when this backend restarts."}
            </p>
          ) : null}
          {setStatus.isError || removeWatch.isError ? (
            <p className="agents-error" role="alert">
              Could not update the watch. Try again.
            </p>
          ) : null}
          {watches.isLoading ? (
            <p className="agents-muted">Loading your agents…</p>
          ) : watches.isError ? (
            <p className="agents-error">
              Could not load watches.{" "}
              <button
                className="library-link"
                type="button"
                onClick={() => void watches.refetch()}
              >
                Try again
              </button>
            </p>
          ) : watches.data?.length ? (
            <ul className="agents-list">
              {watches.data.map((watch) => (
                <li className="agents-item" key={watch.id}>
                  <div className="agents-item-head">
                    <span className={`agents-badge is-${watch.status}`}>
                      {kindLabels[watch.kind]}
                    </span>
                    <strong>{watch.label}</strong>
                  </div>
                  <p className="agents-meta">
                    {watch.status === "expired"
                      ? "Dates passed"
                      : watch.status === "unsupported"
                        ? "Live monitoring unavailable"
                        : watch.status === "paused"
                          ? "Paused"
                          : demoMode
                            ? "Demo only"
                            : scheduleLabel(watch)}
                    {watch.lastCheckedAt &&
                    !demoMode &&
                    watch.status !== "unsupported"
                      ? ` · Last checked ${timestamp(watch.lastCheckedAt)}`
                      : ""}
                  </p>
                  {watch.target.placeName ? (
                    <p className="agents-meta">
                      {watch.target.placeName}
                      {watch.target.locationSource
                        ? ` · Location from ${watch.target.locationSource}`
                        : ""}
                    </p>
                  ) : null}
                  {server?.weatherAvailable &&
                  server.schedulerEnabled &&
                  watch.nextCheckAt ? (
                    <p className="agents-meta">
                      Next due{" "}
                      <time dateTime={watch.nextCheckAt}>
                        {timestamp(watch.nextCheckAt)}
                      </time>
                    </p>
                  ) : null}
                  {watch.lastError ? (
                    <p className="agents-error">{watch.lastError}</p>
                  ) : null}
                  <div className="agents-actions">
                    {watch.status === "active" ||
                    (watch.status === "paused" &&
                      (demoMode || server?.weatherAvailable)) ? (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={setStatus.isPending || removeWatch.isPending}
                        onClick={() =>
                          setStatus.mutate({
                            id: watch.id,
                            status:
                              watch.status === "active" ? "paused" : "active",
                          })
                        }
                      >
                        {watch.status === "active" ? (
                          <>
                            <Pause aria-hidden="true" /> Pause
                          </>
                        ) : (
                          <>
                            <Play aria-hidden="true" /> Resume
                          </>
                        )}
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      aria-expanded={openId === watch.id}
                      onClick={() =>
                        setOpenId(openId === watch.id ? null : watch.id)
                      }
                    >
                      Scan history
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={`Delete ${watch.label}`}
                      disabled={removeWatch.isPending || setStatus.isPending}
                      onClick={() => removeWatch.mutate(watch.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                  {openId === watch.id ? (
                    <WatchResults
                      watchId={watch.id}
                      refreshing={
                        !demoMode &&
                        server?.schedulerEnabled &&
                        watch.status === "active"
                      }
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="agents-muted">
              No watches yet. Create a rain watch to monitor your trip dates.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

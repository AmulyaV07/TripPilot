// Plans a trip with the real agent pipeline: a form, live stages, then the verified result.
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BedDouble,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  CloudSun,
  IndianRupee,
  MapPin,
  Plane,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { tripRequestSchema } from "@trippilot/shared/schemas";
import { apiClient, demoMode } from "../../lib/api/index.js";
import { useRun } from "../../lib/run/use-run.js";
import { TRANSPORT_MODES, toggleMode } from "../../lib/transport-modes.js";
import { RunProgress } from "../run-progress.jsx";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import "../../app/plan-page.css";
import "../../app/transport-modes.css";

const DAY_MS = 24 * 60 * 60 * 1000;
const iso = (days) =>
  new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);

function isFutureDateRange(departure, end) {
  return (
    tripRequestSchema.shape.departureDate.safeParse(departure).success &&
    tripRequestSchema.shape.returnDate.safeParse(end).success &&
    departure >= iso(0) &&
    end >= departure
  );
}

const currency = (amount, unit = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: unit,
    maximumFractionDigits: 0,
  }).format(amount ?? 0);

const steps = [
  {
    icon: Plane,
    label: "Transport & stays",
    detail: "Options with estimated prices",
  },
  {
    icon: CloudSun,
    label: "Weather, sights & dining",
    detail: "Forecasts and places near your destination",
  },
  {
    icon: IndianRupee,
    label: "Budget check",
    detail: "Compares estimated costs with your budget",
  },
  {
    icon: BrainCircuit,
    label: "Itinerary review",
    detail: "Checks stops against available place data",
  },
];

export function emptyPlanForm(destination = "", destinationCountry = "") {
  return {
    origin: "",
    destination,
    destinationCountry,
    departureDate: iso(7),
    returnDate: iso(10),
    travelers: "1",
    budget: "",
    interests: "",
    dietary: "",
    travelStyle: "",
    // Empty means compare every mode the route supports.
    modes: [],
  };
}

// The form holds strings; the API and the shared contract want numbers.
export function requestFromForm(form) {
  return {
    origin: { city: form.origin.trim() },
    destination: {
      city: form.destination.trim(),
      country: form.destinationCountry || undefined,
    },
    departureDate: form.departureDate,
    returnDate: form.returnDate,
    travelers: Number(form.travelers),
    budget: Number(form.budget),
    currency: "INR",
    preferredModes: form.modes ?? [],
    ...Object.fromEntries(
      ["interests", "dietary", "travelStyle"]
        .filter((key) => form[key]?.trim())
        .map((key) => [key, form[key].trim()]),
    ),
  };
}

// A generous editable starting point; the budget check still runs on real estimates.
export function suggestedBudget({ departureDate, returnDate, travelers }) {
  const days =
    Math.max(0, (Date.parse(returnDate) - Date.parse(departureDate)) / DAY_MS) +
    1;
  const people = Math.max(1, Number(travelers) || 1);
  return (Math.round(people * (12000 + 3500 * (days || 4))) / 1000) * 1000;
}

// One message per field keeps the form readable when several checks fail.
export function fieldErrors(issues = []) {
  const errors = {};
  for (const issue of issues) {
    const key = issue.path?.[0] ?? "form";
    errors[key] ??= issue.message;
  }
  return errors;
}

export function planSummary(result) {
  const final = result?.final ?? null;
  const days = final?.itinerary?.days ?? [];
  const ids = days.flatMap((day) =>
    day.items
      // Transport and lodging entries are not places visited.
      .filter(
        (item) => !/^(Depart|Return|Check|Night)\b/.test(item.title ?? ""),
      )
      .flatMap((item) => item.entityIds ?? []),
  );
  return {
    days: days.length,
    places: new Set(ids).size,
    total: final?.breakdown?.total ?? final?.itinerary?.estimatedTotal ?? 0,
    budget: final?.breakdown?.budget ?? 0,
  };
}

function Field({ label, hint, error, children }) {
  return (
    <label className="plan-field">
      <span>{label}</span>
      {children}
      {error ? (
        <small className="plan-field-error" role="alert">
          {error}
        </small>
      ) : hint ? (
        <small>{hint}</small>
      ) : null}
    </label>
  );
}

export default function PlanPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const { data: preferences } = useQuery({
    queryKey: ["preferences"],
    queryFn: () => apiClient.getPreferences(),
  });
  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiClient.getProfile(),
  });
  const [draft, setForm] = useState(() => ({
    ...emptyPlanForm(
      params.get("destination")?.trim().slice(0, 300),
      params.get("country")?.trim().slice(0, 100),
    ),
    origin: params.get("origin")?.trim().slice(0, 300) || null,
    travelers: params.get("travelers") || null,
    budget: params.get("budget") ?? "",
    ...(isFutureDateRange(params.get("departure"), params.get("return"))
      ? {
          departureDate: params.get("departure"),
          returnDate: params.get("return"),
        }
      : {}),
    modes: null,
  }));
  const form = {
    ...draft,
    origin: draft.origin ?? profile?.homeCity ?? "",
    travelers: draft.travelers ?? String(preferences?.defaultTravelers ?? 1),
    modes: draft.modes ?? preferences?.preferredTransportModes ?? [],
  };
  const [errors, setErrors] = useState({});
  const [assumed, setAssumed] = useState(null);
  const [datesTouched, setDatesTouched] = useState(() =>
    isFutureDateRange(params.get("departure"), params.get("return")),
  );
  const [starting, setStarting] = useState(false);
  const [started, setStarted] = useState(null);
  const run = useRun(started?.runId, started?.scenario);
  const finished = run.status === "completed" || run.status === "partial";
  const failed = run.status === "failed";
  const summary = planSummary(run.result);
  const plannerSource = run.result?.final?.sources?.planner;
  const plannerFallback = run.result?.final?.plannerFallback;
  const location = run.failure?.location;
  const currentLocation =
    location &&
    form[location.field].trim() === started?.request[location.field].city
      ? location
      : undefined;

  // Read the value before the updater runs; currentTarget is gone by then.
  const update = (key) => (event) => {
    const value = event.currentTarget.value;
    setAssumed(null);
    if (key === "departureDate" || key === "returnDate") setDatesTouched(true);
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "destination" ? { destinationCountry: "" } : {}),
    }));
  };

  // Assumed dates or budget are shown for confirmation before any planning.
  function review() {
    const guesses = [];
    const next = { ...form };
    if (!datesTouched)
      guesses.push(`Dates: ${next.departureDate} to ${next.returnDate}`);
    if (!String(next.budget).trim()) {
      next.budget = String(Math.round(suggestedBudget(next)));
      guesses.push(`Total budget: ${currency(Number(next.budget))}`);
    }
    if (!guesses.length) return void start(next);
    const parsed = tripRequestSchema.safeParse(requestFromForm(next));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setAssumed({
      form: next,
      guesses: [...guesses, `Travellers: ${next.travelers}`],
    });
  }

  function confirmAssumed() {
    setForm(assumed.form);
    setDatesTouched(true);
    setAssumed(null);
    void start(assumed.form);
  }

  async function start(nextForm = form) {
    const parsed = tripRequestSchema.safeParse(requestFromForm(nextForm));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setStarting(true);
    try {
      const next = await apiClient.startTrip(parsed.data);
      localStorage.setItem(
        "trippilot:destination",
        parsed.data.destination.city,
      );
      setStarted({ ...next, request: parsed.data });
      await queryClient.invalidateQueries({ queryKey: ["trips"] });
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : "We could not start this plan. Try again.",
      });
    } finally {
      setStarting(false);
    }
  }

  function chooseLocation(label) {
    const field = currentLocation.field;
    const next = {
      ...form,
      [field]: label,
      ...(field === "destination" ? { destinationCountry: "" } : {}),
    };
    setForm(next);
    void start(next);
  }

  function raiseBudget() {
    const next = {
      ...form,
      budget: String(Math.round(Number(form.budget) * 1.25)),
    };
    setForm(next);
    void start(next);
  }

  const openTrip = () =>
    navigate(
      `/app/trips/${encodeURIComponent(started.tripId)}?runId=${encodeURIComponent(started.runId)}&scenario=${encodeURIComponent(started.scenario)}`,
    );

  if (demoMode) {
    return (
      <main className="plan-page">
        <header className="plan-page-heading">
          <div>
            <h1>Plan a trip</h1>
            <p>
              Trip planning is available in the app connected to Fastify and
              Ollama.
            </p>
          </div>
        </header>
        <section className="plan-card">
          <h2>Start the live planner</h2>
          <p>
            Run TripPilot locally to plan with your own cities, dates, and
            budget.
          </p>
          <a
            className="ui-button ui-button-primary"
            href="https://github.com/DivayJainDJ/TripPilot#run-the-local-ai-planner"
          >
            Live setup instructions
          </a>
          <Link className="ui-button ui-button-outline" to="/dev/run">
            Open sample execution
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="plan-page">
      <header className="plan-page-heading">
        <div>
          <span className="trip-eyebrow">Trip planner</span>
          <h1>Plan a trip</h1>
          <p>
            Enter your trip details. Add a state or country when a city name is
            shared.
          </p>
        </div>
      </header>

      <div className="plan-page-grid">
        <form
          className="plan-card"
          onSubmit={(event) => {
            event.preventDefault();
            review();
          }}
        >
          <div className="plan-card-head">
            <span className="plan-card-icon">
              <Sparkles size={17} />
            </span>
            <div>
              <strong>Trip details</strong>
              <small>
                Only the two cities are required. Everything else has an
                editable default.
              </small>
            </div>
          </div>

          <div className="plan-field-pair">
            <Field label="Leaving from" error={errors.origin}>
              <Input
                value={form.origin}
                maxLength={300}
                onChange={update("origin")}
              />
            </Field>
            <Field label="Going to" error={errors.destination}>
              <Input
                placeholder="Jaipur or Jaipur, Rajasthan, India"
                maxLength={300}
                value={form.destination}
                onChange={update("destination")}
              />
            </Field>
          </div>

          <div className="plan-field-pair">
            <Field label="Departure" error={errors.departureDate}>
              <Input
                type="date"
                value={form.departureDate}
                onChange={update("departureDate")}
              />
            </Field>
            <Field label="Return" error={errors.returnDate}>
              <Input
                type="date"
                value={form.returnDate}
                onChange={update("returnDate")}
              />
            </Field>
          </div>

          <div className="plan-field-pair">
            <Field
              label="Travellers"
              hint="1 to 12 people"
              error={errors.travelers}
            >
              <Input
                type="number"
                min="1"
                max="12"
                value={form.travelers}
                onChange={update("travelers")}
              />
            </Field>
            <Field
              label="Total budget (optional)"
              hint="INR for everyone. Leave blank for a suggestion."
              error={errors.budget}
            >
              <Input
                type="number"
                min="1"
                step="any"
                value={form.budget}
                onChange={update("budget")}
              />
            </Field>
          </div>

          <div className="plan-field-pair">
            <Field label="Interests (optional)">
              <Input
                placeholder="Forts, food, markets"
                maxLength={200}
                value={form.interests}
                onChange={update("interests")}
              />
            </Field>
            <Field label="Diet (optional)">
              <Input
                placeholder="Vegetarian"
                maxLength={100}
                value={form.dietary}
                onChange={update("dietary")}
              />
            </Field>
          </div>
          <Field label="Travel style (optional)">
            <Input
              placeholder="Relaxed pace, avoid early starts"
              maxLength={100}
              value={form.travelStyle}
              onChange={update("travelStyle")}
            />
          </Field>

          <div className="plan-field" role="group" aria-label="Getting there">
            <span>Getting there</span>
            <div className="transport-mode-chips">
              {TRANSPORT_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={form.modes.includes(mode.id)}
                  className={`transport-mode-chip ${
                    form.modes.includes(mode.id) ? "is-selected" : ""
                  }`}
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      modes: toggleMode(current.modes ?? form.modes, mode.id),
                    }))
                  }
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <small>Leave all off to compare every mode.</small>
          </div>

          {assumed ? (
            <div
              className="plan-assumed"
              role="group"
              aria-label="Confirm assumed settings"
            >
              <strong>Confirm these assumed settings</strong>
              <ul>
                {assumed.guesses.map((guess) => (
                  <li key={guess}>{guess}</li>
                ))}
              </ul>
              <small>Edit any field above, or confirm to start planning.</small>
              <Button type="button" onClick={confirmAssumed}>
                Confirm and plan
              </Button>
            </div>
          ) : null}

          {errors.form ? (
            <p className="plan-form-error" role="alert">
              {errors.form}
            </p>
          ) : null}

          <Button
            className="plan-submit"
            disabled={starting || run.status === "running"}
            type="submit"
          >
            {run.status === "running" ? (
              "Building itinerary…"
            ) : started ? (
              <>
                <RotateCcw size={15} /> Re-plan with these details
              </>
            ) : (
              <>
                <Sparkles size={15} /> Plan this trip
              </>
            )}
          </Button>
          <p className="plan-card-note">
            Flight and stay prices are sample estimates, not live quotes.
            Confirm current prices with the provider before you book.
          </p>
        </form>

        <aside className="plan-side">
          <section className="plan-side-card">
            <h2>What TripPilot checks</h2>
            <ul>
              {steps.map(({ icon: Icon, label, detail }) => (
                <li key={label}>
                  <span>
                    <Icon size={15} />
                  </span>
                  <div>
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </div>
                </li>
              ))}
            </ul>
            <p>
              If the estimated cost exceeds your budget, TripPilot shows the
              difference.
            </p>
          </section>
          <section className="plan-side-card plan-side-tips">
            <h2>What to budget for</h2>
            <ul>
              <li>
                <MapPin size={14} /> Allow time for travel between stops.
              </li>
              <li>
                <CalendarDays size={14} /> Include meals and local transport for
                each day.
              </li>
              <li>
                <BedDouble size={14} /> Check room rates for your dates.
              </li>
            </ul>
          </section>
        </aside>
      </div>

      {started ? (
        <section className="plan-run" aria-label="Trip planning">
          <header className="plan-run-heading">
            <div>
              <h2>
                {started.request.origin.city} →{" "}
                {started.request.destination.city}
              </h2>
              <p>
                {started.request.departureDate} – {started.request.returnDate} ·{" "}
                {started.request.travelers} traveler
                {started.request.travelers === 1 ? "" : "s"} ·{" "}
                {currency(started.request.budget)} budget
              </p>
            </div>
            {finished ? (
              <span className="plan-run-badge is-ok">
                <CheckCircle2 size={15} />{" "}
                {run.status === "partial" ? "Partial plan" : "Plan ready"}
              </span>
            ) : failed ? (
              <span className="plan-run-badge is-failed">
                <CircleAlert size={15} /> failed
              </span>
            ) : (
              <span className="plan-run-badge is-running">
                <Sparkles size={15} /> planning
              </span>
            )}
          </header>

          {finished ? (
            <div className="plan-result">
              <div className="plan-result-stats">
                <span>
                  <strong>{summary.days}</strong>{" "}
                  {summary.days === 1 ? "day" : "days"}
                </span>
                <span>
                  <strong>{summary.places}</strong>{" "}
                  {summary.places === 1 ? "place" : "places"}
                </span>
                <span>
                  <strong>{currency(summary.total)}</strong> of{" "}
                  {currency(summary.budget || started.request.budget)}
                </span>
              </div>
              <p>
                {run.status === "partial"
                  ? "Review the estimates and check the details before booking."
                  : "Confirm prices before booking."}
              </p>
              {run.result?.final?.missing?.includes("stays") ? (
                <p>
                  Lodging is outside the estimate. Open the plan for
                  accommodation options.
                </p>
              ) : null}
              {run.result?.final?.missing?.includes("weather") ? (
                <p>
                  Open the plan for covered forecast days. Check later dates
                  closer to departure.
                </p>
              ) : null}
              {plannerFallback ? (
                <p>
                  <strong>Deterministic fallback.</strong> {plannerFallback}
                </p>
              ) : plannerSource?.startsWith("Ollama (") ? (
                <p>
                  <strong>AI-generated sightseeing schedule.</strong>{" "}
                  {plannerSource}
                </p>
              ) : null}
              {run.result?.final?.sources ? (
                <details>
                  <summary>Data sources and estimates</summary>
                  <ul>
                    {Object.entries(run.result.final.sources).map(
                      ([stage, source]) => (
                        <li key={stage}>
                          {stage} ·{" "}
                          {stage === "weather" && source === "Unavailable"
                            ? "Check the forecast closer to departure"
                            : source}
                        </li>
                      ),
                    )}
                  </ul>
                  {run.result.final.warnings?.map(
                    ({ code, message }, index) => (
                      <p key={`${code}-${index}`}>{message}</p>
                    ),
                  )}
                </details>
              ) : null}
              <div className="plan-result-actions">
                <Button onClick={openTrip}>
                  Open the plan <ArrowRight size={15} />
                </Button>
                <Link
                  className="ui-button ui-button-outline"
                  to={`/app/agents?${new URLSearchParams({
                    city: [
                      started.request.destination.city,
                      started.request.destination.country,
                    ]
                      .filter(Boolean)
                      .join(", "),
                    from: started.request.departureDate,
                    to: started.request.returnDate,
                  })}`}
                >
                  Set a rain watch
                </Link>
                <Button
                  variant="outline"
                  onClick={() => {
                    setStarted(null);
                    setForm(emptyPlanForm());
                  }}
                >
                  Plan another trip
                </Button>
              </div>
            </div>
          ) : null}

          {failed ? (
            <div className="plan-result is-failed">
              {currentLocation ? (
                <div aria-label={`Resolve ${currentLocation.field}`}>
                  <p>{run.failure.message}</p>
                  {currentLocation.choices.length ? (
                    <>
                      <div className="plan-result-actions">
                        {currentLocation.choices.map((label) => (
                          <Button
                            key={label}
                            type="button"
                            variant="outline"
                            disabled={starting}
                            onClick={() => chooseLocation(label)}
                          >
                            {label}
                          </Button>
                        ))}
                      </div>
                      <small>City lookup by Open-Meteo Geocoding</small>
                    </>
                  ) : null}
                </div>
              ) : null}
              <div className="plan-result-actions">
                {(run.failure?.code ?? run.failure?.reason) ===
                "BUDGET_EXCEEDED" ? (
                  <Button onClick={raiseBudget}>
                    <RotateCcw size={15} /> Raise the budget and re-plan
                  </Button>
                ) : null}
                {(!currentLocation ||
                  run.failure.code === "GEOCODING_UNAVAILABLE") && (
                  <Button
                    variant="outline"
                    disabled={starting}
                    onClick={() => void start()}
                  >
                    Try the same details again
                  </Button>
                )}
              </div>
            </div>
          ) : null}

          <RunProgress state={run} showAgentTrace />

          <p className="plan-run-foot">
            <ShieldCheck size={14} />{" "}
            {started.request.travelers > 6
              ? "Large groups usually need a higher budget for transport."
              : "Find your saved plans in Trips."}
          </p>
        </section>
      ) : null}
    </main>
  );
}

// Collects trip details, validates them and starts a mock planning run.
import { useEffect, useMemo, useState } from "react";
import { TRANSPORT_MODES, toggleMode } from "../../lib/transport-modes.js";
import "../../app/transport-modes.css";
import { DayPicker } from "react-day-picker";
import { z } from "zod";
import {
  BedDouble,
  CalendarDays,
  ChevronDown,
  MapPin,
  Mic,
  Minus,
  Plane,
  Plus,
  Search,
  Sparkles,
  Ticket,
  Utensils,
  UsersRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../../lib/api";
import { Button, Input, Modal, Textarea } from "../ui";

const citySchema = z
  .string()
  .trim()
  .min(2, "Choose a city to continue")
  .max(100);
const searchSchema = z
  .object({
    prompt: z
      .string()
      .trim()
      .min(1, "Tell us what you are looking for")
      .max(500),
    origin: citySchema,
    destination: citySchema,
    departureDate: z.iso.date(),
    returnDate: z.iso.date(),
    travelers: z.number().int().min(1).max(12),
  })
  .refine(
    (values) =>
      values.origin.toLocaleLowerCase() !==
      values.destination.toLocaleLowerCase(),
    {
      path: ["destination"],
      message: "Choose a destination different from your starting point",
    },
  );

const cityOptions = [
  { city: "Bengaluru", detail: "Bengaluru, India · BLR" },
  { city: "Goa", detail: "Goa, India · GOI" },
  { city: "Mumbai", detail: "Mumbai, India · BOM" },
  { city: "Delhi", detail: "New Delhi, India · DEL" },
  { city: "Kochi", detail: "Kochi, India · COK" },
  { city: "Jaipur", detail: "Jaipur, India · JAI" },
];
const categories = {
  stays: {
    title: "Find a stay",
    Icon: BedDouble,
    prompt: "Example: a hotel near Miramar Beach",
  },
  flights: {
    title: "Find flights",
    Icon: Plane,
    prompt: "Example: a nonstop flight to Goa",
  },
  events: {
    title: "Find events",
    Icon: Ticket,
    prompt: "Example: live music in Panaji",
  },
  eats: {
    title: "Find restaurants",
    Icon: Utensils,
    prompt: "Example: vegetarian restaurants in Panaji",
  },
  experiences: {
    title: "Find things to do",
    Icon: Sparkles,
    prompt: "Example: walking tours in Fontainhas",
  },
};
const flightTypes = ["Round trip", "One way"];
const countKeys = ["adults", "children", "infants", "pets"];
const countLimits = {
  adults: [1, 9],
  children: [0, 11],
  infants: [0, 4],
  pets: [0, 4],
};

export function changeTravelerCount(counts, key, delta) {
  if (!countKeys.includes(key)) return counts;
  const [min, max] = countLimits[key];
  const nextValue = Math.min(max, Math.max(min, counts[key] + delta));
  if (nextValue === counts[key]) return counts;
  const next = { ...counts, [key]: nextValue };
  if (next.adults + next.children > 12) return counts;
  return next;
}

function dateValue(date) {
  return date
    ? new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10)
    : "";
}

function CityField({ label, value, onChange, placeholder }) {
  const [focused, setFocused] = useState(false);
  const options = cityOptions.filter(({ city }) =>
    city.toLocaleLowerCase().includes(value.toLocaleLowerCase()),
  );
  return (
    <div className="search-city-field">
      <label className="search-field-label">{label}</label>
      <Input
        aria-label={label}
        autoComplete="off"
        onBlur={() => window.setTimeout(() => setFocused(false), 120)}
        onChange={(event) => onChange(event.currentTarget.value)}
        onFocus={() => setFocused(true)}
        placeholder={placeholder}
        value={value}
      />
      {focused && options.length ? (
        <div
          className="search-city-options"
          role="listbox"
          aria-label={`${label} suggestions`}
        >
          {options.map((option) => (
            <button
              aria-label={option.detail}
              key={option.city}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(option.city);
                setFocused(false);
              }}
              role="option"
              type="button"
            >
              <MapPin aria-hidden="true" />
              <span>
                <strong>{option.city}</strong>
                <small>{option.detail}</small>
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function CounterRow({ label, detail, value, onChange, min, max }) {
  return (
    <div className="search-counter-row">
      <span>
        <strong>{label}</strong>
        <small>{detail}</small>
      </span>
      <div className="search-counter-controls">
        <Button
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => onChange(-1)}
          variant="outline"
        >
          <Minus aria-hidden="true" />
        </Button>
        <output aria-label={`${label} count`}>{value}</output>
        <Button
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(1)}
          variant="outline"
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function SearchModal({
  open,
  category = "stays",
  onOpenChange,
  initialPrompt = "",
  client = apiClient,
}) {
  const navigate = useNavigate();
  const config = categories[category] ?? categories.stays;
  const [prompt, setPrompt] = useState(initialPrompt);
  const [origin, setOrigin] = useState(
    category === "flights" ? "" : "Bengaluru",
  );
  const [destination, setDestination] = useState("");
  const [tripType, setTripType] = useState("Round trip");
  const [preferredModes, setPreferredModes] = useState([]);
  const [counts, setCounts] = useState({
    adults: 1,
    children: 0,
    infants: 0,
    pets: 0,
  });
  const [range, setRange] = useState({ from: undefined, to: undefined });
  const [panel, setPanel] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPrompt(initialPrompt);
    setError("");
    setPanel("");
    const from = new Date();
    from.setDate(from.getDate() + 14);
    const to = new Date(from);
    to.setDate(to.getDate() + 3);
    setRange({ from, to });
  }, [open, initialPrompt]);

  const dates = useMemo(
    () => ({
      departureDate: dateValue(range.from),
      returnDate: dateValue(range.to ?? range.from),
    }),
    [range],
  );
  const totalTravelers = counts.adults + counts.children;
  const canSubmit = Boolean(
    destination.trim() &&
    prompt.trim() &&
    dates.departureDate &&
    (category !== "flights" || origin.trim()) &&
    !submitting,
  );

  async function submit(event) {
    event.preventDefault();
    setError("");
    const parsed = searchSchema.safeParse({
      prompt,
      origin: origin || "Bengaluru",
      destination,
      ...dates,
      returnDate:
        tripType === "One way" ? dates.departureDate : dates.returnDate,
      travelers: totalTravelers,
    });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Check your trip details and try again.",
      );
      return;
    }
    setSubmitting(true);
    try {
      const city = (name) => ({ city: name, country: "India" });
      // The real pipeline plans the trip the traveller just typed in.
      const run = await client.startTrip({
        origin: city(parsed.data.origin),
        destination: city(parsed.data.destination),
        departureDate: parsed.data.departureDate,
        returnDate: parsed.data.returnDate,
        travelers: parsed.data.travelers,
        // The budget gate needs headroom per traveller, not a flat number.
        budget: 15000 * parsed.data.travelers,
        currency: "INR",
        preferredModes,
      });
      if (typeof window !== "undefined")
        window.sessionStorage.setItem(
          "trippilot.lastRun",
          JSON.stringify({
            tripId: run.tripId,
            runId: run.runId,
            scenario: run.scenario,
          }),
        );
      onOpenChange(false);
      navigate(
        `/app/trips/${encodeURIComponent(run.tripId)}?runId=${encodeURIComponent(run.runId)}&scenario=${run.scenario}`,
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not start this trip. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const Icon = config.Icon;
  const locationSummary =
    category === "flights"
      ? origin && destination
        ? `${origin} → ${destination}`
        : "Leaving from · Going to"
      : destination || "Add a destination";
  const dateSummary = range.from
    ? `${dateValue(range.from)}${tripType === "One way" || !range.to ? "" : ` – ${dateValue(range.to)}`}`
    : "Add dates";

  return (
    <Modal
      description="A few details help us shape the right trip."
      onOpenChange={onOpenChange}
      open={open}
      themeClassName="theme-dark search-modal-theme"
      title={config.title}
    >
      <form className="search-modal-form" onSubmit={submit}>
        <div className="search-modal-prompt-icon">
          <Icon aria-hidden="true" />
        </div>
        {category === "flights" ? (
          <>
            <div
              aria-label="Flight type"
              className="search-flight-types"
              role="group"
            >
              {flightTypes.map((type) => (
                <button
                  aria-pressed={tripType === type}
                  className={tripType === type ? "is-selected" : ""}
                  key={type}
                  onClick={() => setTripType(type)}
                  type="button"
                >
                  {type}
                </button>
              ))}
            </div>
            <div
              aria-label="Getting there"
              className="transport-mode-chips"
              role="group"
            >
              {TRANSPORT_MODES.map((mode) => (
                <button
                  aria-pressed={preferredModes.includes(mode.id)}
                  className={`transport-mode-chip ${
                    preferredModes.includes(mode.id) ? "is-selected" : ""
                  }`}
                  key={mode.id}
                  onClick={() =>
                    setPreferredModes((current) => toggleMode(current, mode.id))
                  }
                  type="button"
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </>
        ) : null}
        <Textarea
          aria-label="Trip details"
          className="search-modal-textarea"
          maxLength={500}
          micSlot={
            <button
              aria-label="Voice input coming soon"
              className="search-mic-button"
              disabled
              title="Voice input coming soon"
              type="button"
            >
              <Mic aria-hidden="true" />
            </button>
          }
          onChange={(event) => setPrompt(event.currentTarget.value)}
          placeholder={config.prompt}
          value={prompt}
        />

        <div className="search-detail-rows">
          <button
            aria-expanded={panel === "where"}
            className="search-detail-row"
            onClick={() => setPanel(panel === "where" ? "" : "where")}
            type="button"
          >
            <span className="search-detail-icon">
              <MapPin aria-hidden="true" />
            </span>
            <span>
              <strong>{category === "flights" ? "Route" : "Where"}</strong>
              <small>{locationSummary}</small>
            </span>
            <ChevronDown aria-hidden="true" className="search-detail-chevron" />
          </button>
          {panel === "where" ? (
            <div className="search-detail-panel">
              {category === "flights" ? (
                <div className="search-city-grid">
                  <CityField
                    label="Leaving from"
                    placeholder="City or airport"
                    value={origin}
                    onChange={setOrigin}
                  />
                  <CityField
                    label="Going to"
                    placeholder="City or airport"
                    value={destination}
                    onChange={setDestination}
                  />
                </div>
              ) : (
                <CityField
                  label="Destination"
                  placeholder="City or airport"
                  value={destination}
                  onChange={setDestination}
                />
              )}
            </div>
          ) : null}
          <button
            aria-expanded={panel === "when"}
            className="search-detail-row"
            onClick={() => setPanel(panel === "when" ? "" : "when")}
            type="button"
          >
            <span className="search-detail-icon">
              <CalendarDays aria-hidden="true" />
            </span>
            <span>
              <strong>When</strong>
              <small>{dateSummary}</small>
            </span>
            <ChevronDown aria-hidden="true" className="search-detail-chevron" />
          </button>
          {panel === "when" ? (
            <div className="search-detail-panel search-calendar-panel">
              <DayPicker
                mode={tripType === "One way" ? "single" : "range"}
                numberOfMonths={1}
                selected={tripType === "One way" ? range.from : range}
                onSelect={(selected) =>
                  setRange(
                    tripType === "One way"
                      ? { from: selected, to: undefined }
                      : { from: selected?.from, to: selected?.to },
                  )
                }
                disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
              />
            </div>
          ) : null}
          <button
            aria-expanded={panel === "who"}
            className="search-detail-row"
            onClick={() => setPanel(panel === "who" ? "" : "who")}
            type="button"
          >
            <span className="search-detail-icon">
              <UsersRound aria-hidden="true" />
            </span>
            <span>
              <strong>Who</strong>
              <small>
                {totalTravelers} traveler{totalTravelers === 1 ? "" : "s"}
                {counts.infants ? ` · ${counts.infants} infant` : ""}
                {counts.pets ? ` · ${counts.pets} pet` : ""}
              </small>
            </span>
            <ChevronDown aria-hidden="true" className="search-detail-chevron" />
          </button>
          {panel === "who" ? (
            <div className="search-detail-panel search-who-panel">
              <CounterRow
                label="Adults"
                detail="Ages 13 or above"
                value={counts.adults}
                min={1}
                max={9}
                onChange={(delta) =>
                  setCounts((current) =>
                    changeTravelerCount(current, "adults", delta),
                  )
                }
              />
              <CounterRow
                label="Children"
                detail="Ages 2–12"
                value={counts.children}
                min={0}
                max={11}
                onChange={(delta) =>
                  setCounts((current) =>
                    changeTravelerCount(current, "children", delta),
                  )
                }
              />
              <CounterRow
                label="Infants"
                detail="Under 2 years"
                value={counts.infants}
                min={0}
                max={4}
                onChange={(delta) =>
                  setCounts((current) =>
                    changeTravelerCount(current, "infants", delta),
                  )
                }
              />
              <CounterRow
                label="Pets"
                detail="Coming along"
                value={counts.pets}
                min={0}
                max={4}
                onChange={(delta) =>
                  setCounts((current) =>
                    changeTravelerCount(current, "pets", delta),
                  )
                }
              />
              <Button
                className="search-who-update"
                onClick={() => setPanel("")}
              >
                Update
              </Button>
            </div>
          ) : null}
        </div>
        {error ? (
          <p className="search-form-error" role="alert">
            {error}
          </p>
        ) : null}
        <Button
          className="search-find-button"
          disabled={!canSubmit}
          type="submit"
        >
          <Search aria-hidden="true" />
          {submitting ? "Starting your trip…" : "Find"}
        </Button>
      </form>
    </Modal>
  );
}

export { searchSchema, countLimits };

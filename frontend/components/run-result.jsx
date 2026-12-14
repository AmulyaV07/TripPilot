"use client";
// Shows the planner's itinerary plus the budget and critic output behind it.
import { useDeveloperDetails } from "../lib/settings/developer-details.js";
import { Card } from "./ui/card";

const money = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount ?? 0);

const costLineLabels = {
  transport: "Transport",
  stay: "Stay",
  food: "Food",
  localTravel: "Local travel",
  entryFees: "Entry fees",
};

const assumptionLines = [
  ["foodPerDayPerTraveler", "Food per traveller per day"],
  ["localTravelPerDay", "Local travel per day"],
  ["entryFeePerAttraction", "Entry fee per attraction"],
  ["maxPaidAttractions", "Paid attractions"],
  ["bufferPercent", "Buffer"],
];

function ItineraryDays({ itinerary }) {
  if (!itinerary?.days?.length) return null;
  return (
    <ol className="grid gap-3">
      {itinerary.days.map((day) => (
        <li key={day.date} className="rounded-2xl border border-border p-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            {day.date}
          </p>
          <ul className="mt-2 grid gap-1 text-sm">
            {day.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>{item.title}</span>
                <span className="text-muted-foreground">
                  {money(item.estimatedCost, itinerary.currency)}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export function RunResult({ state }) {
  const { showDeveloperDetails } = useDeveloperDetails();
  const result = state?.result;
  if (!result) return null;
  const final = result.final ?? {};
  const breakdown = result.budget ?? final.breakdown;
  const itinerary = final.itinerary ?? state.itinerary;
  const warnings = final.warnings ?? result.warnings ?? [];
  const repairs = final.repairs ?? [];
  const missing = final.missing ?? [];

  return (
    <Card aria-label="Trip result" className="grid gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="display-font text-2xl font-semibold">Your plan</h2>
        <span className="text-sm text-muted-foreground">
          {final.status === "complete"
            ? "Complete"
            : final.status === "partial"
              ? "Partial plan"
              : "In progress"}
          {missing.length ? ` · missing ${missing.join(", ")}` : ""}
        </span>
      </div>

      <ItineraryDays itinerary={itinerary} />

      {breakdown ? (
        <div className="grid gap-2 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <p className="font-semibold">Budget</p>
            <p className="text-muted-foreground">
              {breakdown.mode} · {breakdown.travelers} traveller
              {breakdown.travelers === 1 ? "" : "s"} · {breakdown.nights} night
              {breakdown.nights === 1 ? "" : "s"}
            </p>
          </div>
          <ul className="grid gap-1">
            {Object.entries(costLineLabels).map(([key, label]) => (
              <li key={key} className="flex justify-between gap-3">
                <span>{label}</span>
                <span>{money(breakdown.lines[key], breakdown.currency)}</span>
              </li>
            ))}
            <li className="flex justify-between gap-3 font-medium">
              <span>Buffer</span>
              <span>{money(breakdown.buffer, breakdown.currency)}</span>
            </li>
            <li className="flex justify-between gap-3 border-t border-border pt-1 font-semibold">
              <span>
                Total of {money(breakdown.budget, breakdown.currency)}
              </span>
              <span>{money(breakdown.total, breakdown.currency)}</span>
            </li>
          </ul>
          <details className="text-sm text-muted-foreground">
            <summary>Cost assumptions</summary>
            <ul className="mt-2 grid gap-1">
              {assumptionLines.map(([key, label]) => (
                <li key={key} className="flex justify-between gap-3">
                  <span>{label}</span>
                  <span>
                    {key === "bufferPercent"
                      ? `${Math.round((breakdown.assumptions[key] ?? 0) * 100)}%`
                      : key === "maxPaidAttractions"
                        ? breakdown.assumptions[key]
                        : money(breakdown.assumptions[key], breakdown.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      ) : null}

      <div className="grid gap-2 text-sm">
        <p className="font-semibold">Verification</p>
        {warnings.length === 0 && repairs.length === 0 ? (
          <p className="text-muted-foreground">
            Every reference exists in our data; no issues found.
          </p>
        ) : null}
        {warnings.length > 0 ? (
          <ul className="grid gap-1 text-muted-foreground">
            {warnings.map((warning) => (
              <li key={`${warning.code}-${warning.message}`}>
                {showDeveloperDetails ? `${warning.code}: ` : ""}
                {warning.message}
              </li>
            ))}
          </ul>
        ) : null}
        {repairs.length > 0 ? (
          <ul className="grid gap-1 text-muted-foreground">
            {repairs.map((repair) => (
              <li key={`${repair.code}-${repair.message}`}>
                {showDeveloperDetails ? `Fixed ${repair.code}: ` : "Fixed: "}
                {repair.message}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}

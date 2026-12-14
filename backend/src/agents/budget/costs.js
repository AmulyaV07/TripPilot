// Pure cost arithmetic and option selection for the deterministic budget stage.
import { localTransportFor } from "../transport/estimates.js";
import { BUDGET_ASSUMPTIONS, MAX_REPLANS } from "./constants.js";

const MODES = ["best-value", "cheapest-stay", "budget-mode"];
const MAX_JOURNEY_MINUTES = 12 * 60;
const SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

export function formatMoney(amount, currency = "INR") {
  return `${SYMBOLS[currency] ?? currency}${Math.round(amount).toLocaleString("en-IN")}`;
}

// Attempt 0 picks mid-tier options, then each re-plan walks down to the cheapest.
export function selectionModeFor(replanCount) {
  return MODES[Math.min(Math.max(replanCount, 0), MAX_REPLANS)];
}

function sortedByPrice(items, key) {
  return [...items].sort(
    (left, right) => left[key] - right[key] || left.id.localeCompare(right.id),
  );
}

function pickStay(stays, mode) {
  if (!stays.length) return null;
  const sorted = sortedByPrice(stays, "perNightEstimate");
  if (mode !== "best-value") return sorted[0];
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

export function selectOptions({ mode, transport, stay, preferredModes = [] }) {
  const options = transport?.options ?? [];
  // A traveller's preferred modes win when at least one is actually offered.
  const preferred = preferredModes.length
    ? options.filter((option) => preferredModes.includes(option.mode))
    : [];
  // Journeys over 12 hours are only chosen when nothing quicker exists.
  const offered = preferred.length ? preferred : options;
  const practical = offered.filter(
    (option) => !(option.durationMinutes > MAX_JOURNEY_MINUTES),
  );
  const pool = practical.length ? practical : offered;
  const transportOption = sortedByPrice(pool, "pricePerTraveler")[0] ?? null;
  return {
    transportOption,
    stayOption: pickStay(stay?.stays ?? [], mode),
  };
}

function sumLines(lines) {
  return Object.values(lines).reduce((total, amount) => total + amount, 0);
}

export function computeBreakdown({
  request,
  transport,
  stay,
  attractions,
  replanCount,
}) {
  const mode = selectionModeFor(replanCount);
  const nights = stay?.nights ?? 0;
  const days = nights > 0 ? nights + 1 : 1;
  const travelers = request.travelers;
  const localTransport = localTransportFor(request.destination.city);
  const { transportOption, stayOption } = selectOptions({
    mode,
    transport,
    stay,
    preferredModes: request.preferredModes ?? [],
  });
  const budgetMode = mode === "budget-mode";
  const places = attractions?.places ?? [];
  const paidAttractions = budgetMode
    ? 0
    : Math.min(places.length, BUDGET_ASSUMPTIONS.maxPaidAttractions);

  const lines = {
    // Return fare is assumed equal to the outbound estimate.
    transport: (transportOption?.pricePerTraveler ?? 0) * travelers * 2,
    stay: (stayOption?.perNightEstimate ?? 0) * nights,
    food: BUDGET_ASSUMPTIONS.foodPerDayPerTraveler * days * travelers,
    localTravel: budgetMode ? 0 : localTransport.perDay * days,
    entryFees:
      BUDGET_ASSUMPTIONS.entryFeePerAttraction * paidAttractions * travelers,
  };
  const subtotal = sumLines(lines);
  const buffer = Math.round(subtotal * BUDGET_ASSUMPTIONS.bufferPercent);

  return {
    currency: request.currency,
    budget: request.budget,
    travelers,
    nights,
    days,
    mode,
    selected: {
      transportId: transportOption?.id ?? null,
      transportMode: transportOption?.mode ?? null,
      stayId: stayOption?.id ?? null,
    },
    localTransport: {
      tier: localTransport.tier,
      mode: localTransport.mode,
      perDay: localTransport.perDay,
    },
    lines,
    subtotal,
    buffer,
    total: subtotal + buffer,
    assumptions: {
      ...BUDGET_ASSUMPTIONS,
      // Local travel now comes from the city-tier table, not the flat default.
      localTravelPerDay: localTransport.perDay,
    },
  };
}

function largestCategory(lines) {
  return Object.entries(lines).reduce((best, entry) =>
    entry[1] > best[1] ? entry : best,
  )[0];
}

export function buildFeedback({ breakdown, stay }) {
  const { currency } = breakdown;
  const overBy = breakdown.total - breakdown.budget;
  const stays = sortedByPrice(stay?.stays ?? [], "perNightEstimate");
  const chosen = stays.find((entry) => entry.id === breakdown.selected.stayId);
  const cheaperStay = stays.find(
    (entry) =>
      entry.perNightEstimate < (chosen?.perNightEstimate ?? Number.MAX_VALUE),
  );

  const suggestions = [];
  if (cheaperStay) {
    suggestions.push(
      `Use the cheaper stay tier: ${cheaperStay.name} at ${formatMoney(
        cheaperStay.perNightEstimate,
        currency,
      )} per night instead of ${chosen.name}.`,
    );
  }
  if (breakdown.mode !== "budget-mode") {
    suggestions.push(
      "Drop paid attraction entries and local travel for a budget run.",
    );
  }
  suggestions.push(
    `Raise the budget by ${formatMoney(overBy, currency)} or shorten the trip.`,
  );

  return {
    code: "BUDGET_EXCEEDED",
    overBy,
    largestCategory: largestCategory(breakdown.lines),
    suggestions,
  };
}

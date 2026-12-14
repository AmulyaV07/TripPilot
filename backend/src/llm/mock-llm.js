// Scripted LLM for tests and DEMO_MODE: deterministic responses, no network.
import { UpstreamError } from "@trippilot/shared/schemas";

const DEFAULT_USAGE = { inputTokens: 120, outputTokens: 80 };
const DAY_MS = 24 * 60 * 60 * 1000;

function firstMatch(text, pattern, group = 1) {
  return text.match(pattern)?.[group];
}

// Every catalogue line is "id | name | ...", so titles can use real names.
function namesById(prompt) {
  return new Map(
    [...prompt.matchAll(/^- id: (\S+) \| ([^|]+)/gm)].map((match) => [
      match[1],
      match[2].trim(),
    ]),
  );
}

function dateRange(start, end) {
  if (!start || !end) return [];
  const dates = [];
  const last = Date.parse(`${end}T00:00:00Z`);
  for (let at = Date.parse(`${start}T00:00:00Z`); at <= last; at += DAY_MS) {
    dates.push(new Date(at).toISOString().slice(0, 10));
  }
  return dates;
}

// Builds an itinerary that only references ids taken from the prompt itself.
export function groundedItinerary(prompt) {
  const weatherDates = [
    ...prompt.matchAll(/^- id: wx-(\d{4}-\d{2}-\d{2})/gm),
  ].map((match) => match[1]);
  const departureDate = firstMatch(prompt, /^Trip: \d+ days, (\S+) to/m);
  const returnDate = firstMatch(prompt, /^Trip: \d+ days, \S+ to (\S+),/m);
  const currency = firstMatch(prompt, /^Currency: (\w+)\./m) ?? "INR";

  const transportId = firstMatch(prompt, /^- id: (\S+) \| [^|]+ \| departs/m);
  const transportPrice = Number(
    firstMatch(prompt, /\| (\d+) \w+ per traveler/m) ?? 0,
  );
  const stayId = firstMatch(
    prompt,
    /^- id: (\S+) \| [^|]+ \| [^|]+ \| \d+ \w+ per night/m,
  );
  const stayPrice = Number(
    firstMatch(prompt, /\| (\d+) \w+ per night \|/m) ?? 0,
  );
  const nights = Number(firstMatch(prompt, /per night \| (\d+) nights/m) ?? 0);

  const attractionBlock = prompt.split("Attractions:")[1] ?? "";
  const attractionIds = [...attractionBlock.matchAll(/^- id: (\S+)/gm)].map(
    (match) => match[1],
  );

  const dates = weatherDates.length
    ? weatherDates
    : dateRange(departureDate, returnDate);
  const transportCost = transportPrice;
  const stayCost = stayPrice * nights;

  const names = namesById(prompt);
  const nameOf = (id, fallback) => names.get(id) ?? fallback;
  const days = dates.map((date, index) => {
    const items = [];
    if (index === 0 && transportId) {
      items.push({
        id: `item-${date}-transport`,
        title: `Travel: ${nameOf(transportId, "your booked transport")}`,
        entityIds: [transportId],
        estimatedCost: transportCost,
      });
    }
    // The stay covers every night, so the critic can verify coverage.
    if (index < dates.length - 1 && stayId) {
      items.push({
        id: `item-${date}-stay`,
        title:
          index === 0
            ? `Check in at ${nameOf(stayId, "your stay")}`
            : `Night at ${nameOf(stayId, "your stay")}`,
        entityIds: [stayId],
        estimatedCost: index === 0 ? stayCost : 0,
      });
    }
    if (index < attractionIds.length) {
      items.push({
        id: `item-${date}-visit`,
        title: `Visit ${nameOf(attractionIds[index], "a verified place")}`,
        entityIds: [attractionIds[index]],
        estimatedCost: 0,
      });
    }
    return { date, items };
  });

  return {
    days,
    currency,
    estimatedTotal: transportCost + stayCost,
  };
}

function renderStep(step, prompt) {
  if (step.kind === "grounded") {
    return { text: JSON.stringify(groundedItinerary(prompt)), parsed: null };
  }
  if (step.kind === "invalid-json") {
    return { text: '{"days": [', parsed: null };
  }
  if (step.kind === "invalid-schema") {
    return {
      text: JSON.stringify({ days: [], currency: "INR" }),
      parsed: null,
    };
  }
  if (step.kind === "valid") {
    if (!step.itinerary) throw new Error("a valid step needs an itinerary");
    return { text: JSON.stringify(step.itinerary), parsed: null };
  }
  throw new Error(`unknown mock step kind: ${step.kind}`);
}

// One mock LLM serves every run in a demo process, so a lone grounded step
// must keep answering instead of running out after the first plan.
export function createMockLlm({
  script = [{ kind: "grounded" }],
  repeat = script.length === 1 && script[0].kind === "grounded",
} = {}) {
  const calls = [];
  return {
    id: "mock",
    calls,
    async complete({ system, prompt }) {
      const step =
        script[calls.length] ??
        (repeat ? script[script.length - 1] : undefined);
      if (!step) throw new UpstreamError("mock llm script exhausted");
      calls.push({ system, prompt });
      return {
        ...renderStep(step, prompt),
        usage: step.usage ?? DEFAULT_USAGE,
      };
    },
  };
}

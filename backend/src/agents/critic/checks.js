// Deterministic checks over an itinerary and the tool data it claims to use.
import { modeIsFeasible } from "../transport/feasibility.js";
import { CRITIC_RULES, DAY_MS } from "./constants.js";

const PLAN_TYPES = new Set([
  "transport",
  "stay",
  "attraction",
  "restaurant",
  "event",
]);

export function dateRange(start, end) {
  const dates = [];
  const last = Date.parse(`${end}T00:00:00Z`);
  for (let at = Date.parse(`${start}T00:00:00Z`); at <= last; at += DAY_MS) {
    dates.push(new Date(at).toISOString().slice(0, 10));
  }
  return dates;
}

export function buildEntityIndex({ transport, stay, attractions, weather }) {
  const index = new Map();
  for (const option of transport?.options ?? []) {
    index.set(option.id, { type: "transport", name: option.name });
  }
  for (const entry of stay?.stays ?? []) {
    index.set(entry.id, { type: "stay", name: entry.name });
  }
  for (const place of attractions?.places ?? []) {
    index.set(place.id, { type: place.type, name: place.name });
  }
  for (const day of weather?.days ?? []) {
    index.set(`wx-${day.date}`, {
      type: "weather",
      name: `weather ${day.date}`,
    });
  }
  return index;
}

const violation = (code, message, extra = {}) => ({ code, message, ...extra });

// a. Every id must exist in tool data and be usable inside a plan.
export function checkEntities(itinerary, index) {
  const violations = [];
  for (const day of itinerary.days) {
    for (const item of day.items) {
      for (const id of item.entityIds) {
        const entity = index.get(id);
        if (!entity) {
          violations.push(
            violation(
              "UNKNOWN_ENTITY",
              `Unknown entity "${id}" on ${day.date}`,
              { date: day.date, itemId: item.id },
            ),
          );
        } else if (!PLAN_TYPES.has(entity.type)) {
          violations.push(
            violation(
              "UNKNOWN_ENTITY",
              `"${id}" is a ${entity.type} entity and cannot be a plan item on ${day.date}`,
              { date: day.date, itemId: item.id },
            ),
          );
        }
      }
    }
  }
  return violations;
}

function hourOf(iso) {
  return Number(iso.slice(11, 13));
}

// b. Timed items stay inside the day window and never overlap.
export function checkTimes(itinerary) {
  const violations = [];
  for (const day of itinerary.days) {
    const timed = [];
    for (const item of day.items) {
      if (!item.startTime || !item.endTime) continue;
      const start = Date.parse(item.startTime);
      const end = Date.parse(item.endTime);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        violations.push(
          violation(
            "TIME_OVERLAP",
            `"${item.title}" has an unusable time range on ${day.date}`,
            {
              date: day.date,
              itemId: item.id,
            },
          ),
        );
        continue;
      }
      const startHour = hourOf(item.startTime);
      const endHour = hourOf(item.endTime);
      if (
        startHour < CRITIC_RULES.dayStartHour ||
        endHour > CRITIC_RULES.dayEndHour
      ) {
        violations.push(
          violation(
            "TIME_OVERLAP",
            `"${item.title}" runs outside the ${CRITIC_RULES.dayStartHour}:00-${CRITIC_RULES.dayEndHour}:00 day window on ${day.date}`,
            { date: day.date, itemId: item.id },
          ),
        );
      }
      timed.push({ item, start, end });
    }
    timed.sort((left, right) => left.start - right.start);
    for (let index = 1; index < timed.length; index += 1) {
      const previous = timed[index - 1];
      const current = timed[index];
      if (current.start < previous.end) {
        violations.push(
          violation(
            "TIME_OVERLAP",
            `"${current.item.title}" overlaps "${previous.item.title}" on ${day.date}`,
            { date: day.date, itemId: current.item.id },
          ),
        );
      }
    }
  }
  return violations;
}

// A sightseeing stop is only visited once in a trip.
export function checkDuplicates(itinerary, index) {
  const seen = new Set();
  const violations = [];
  for (const day of itinerary.days) {
    for (const item of day.items) {
      for (const id of item.entityIds) {
        if (index.get(id)?.type !== "attraction") continue;
        if (seen.has(id))
          violations.push(
            violation("DUPLICATE", `"${item.title}" is scheduled twice`, {
              date: day.date,
              itemId: item.id,
            }),
          );
        seen.add(id);
      }
    }
  }
  return violations;
}

// c. Exactly one day entry per requested date.
export function checkDates(request, itinerary) {
  const expected = dateRange(request.departureDate, request.returnDate);
  const actual = itinerary.days.map((day) => day.date);
  const violations = [];
  for (const date of expected) {
    const count = actual.filter((entry) => entry === date).length;
    if (count === 0) {
      violations.push(
        violation("DATE_RANGE", `Missing plan for ${date}`, { date }),
      );
    } else if (count > 1) {
      violations.push(
        violation("DATE_RANGE", `${date} is planned ${count} times`, { date }),
      );
    }
  }
  for (const date of actual) {
    if (!expected.includes(date)) {
      violations.push(
        violation("DATE_RANGE", `${date} is outside the trip dates`, { date }),
      );
    }
  }
  return violations;
}

// d. The recomputed item total must fit the budget.
export function checkBudget(breakdown, itinerary) {
  const total = itinerary.days.reduce(
    (sum, day) =>
      sum + day.items.reduce((daySum, item) => daySum + item.estimatedCost, 0),
    0,
  );
  if (total > breakdown.budget) {
    return [
      violation(
        "BUDGET",
        `Plan items cost ${total} ${breakdown.currency} against a ${breakdown.budget} ${breakdown.currency} budget`,
      ),
    ];
  }
  return [];
}

// e. The selected transport and stay must actually appear.
export function checkCoverage({ request, breakdown, itinerary, stay }) {
  const violations = [];
  const usedIds = itinerary.days.flatMap((day) =>
    day.items.flatMap((item) => item.entityIds),
  );
  if (
    breakdown.selected.transportId &&
    !usedIds.includes(breakdown.selected.transportId)
  ) {
    violations.push(
      violation(
        "COVERAGE",
        `Outbound transport ${breakdown.selected.transportId} is missing from the plan`,
      ),
    );
  }
  const nightDates = dateRange(request.departureDate, request.returnDate).slice(
    0,
    -1,
  );
  if (!breakdown.selected.stayId && (stay == null || stay.stays.length > 0)) {
    violations.push(
      violation("COVERAGE", "No stay was selected for this plan"),
    );
  } else if (breakdown.selected.stayId) {
    const stayDates = itinerary.days
      .filter((day) =>
        day.items.some((item) =>
          item.entityIds.includes(breakdown.selected.stayId),
        ),
      )
      .map((day) => day.date);
    for (const date of nightDates) {
      if (!stayDates.includes(date)) {
        violations.push(
          violation("COVERAGE", `No stay covers the night of ${date}`, {
            date,
          }),
        );
      }
    }
  }
  return violations;
}

// g. The chosen mode must be one the route actually supports.
export function checkTransportMode({ request, breakdown, transport }) {
  if (!breakdown.selected.transportId) return [];
  const option = (transport?.options ?? []).find(
    (entry) => entry.id === breakdown.selected.transportId,
  );
  if (!option) return [];
  const distanceKm = option.distanceKm ?? transport?.route?.distanceKm;
  const feasible = modeIsFeasible({
    mode: option.mode,
    originCity: request.origin.city,
    destinationCity: request.destination.city,
    distanceKm,
  });
  if (feasible) return [];
  return [
    violation(
      "MODE_NOT_FEASIBLE",
      `${option.mode} cannot be used from ${request.origin.city} to ${request.destination.city}`,
    ),
  ];
}

// f. Outdoors on a wet day is a warning, never a failure.
export function checkWeather(itinerary, weather) {
  if (!weather?.days?.length) return [];
  const byDate = new Map(weather.days.map((day) => [day.date, day]));
  const warnings = [];
  for (const day of itinerary.days) {
    const forecast = byDate.get(day.date);
    if (!forecast) continue;
    const wet =
      forecast.precipitationMm >= CRITIC_RULES.heavyRainMm ||
      CRITIC_RULES.heavyRainSummaries.includes(forecast.summary);
    if (!wet) continue;
    for (const item of day.items) {
      if (!CRITIC_RULES.outdoorPattern.test(item.title)) continue;
      warnings.push(
        violation(
          "WEATHER_CONFLICT",
          `"${item.title}" is outdoors on a wet day (${forecast.summary})`,
          { date: day.date, itemId: item.id },
        ),
      );
    }
  }
  return warnings;
}

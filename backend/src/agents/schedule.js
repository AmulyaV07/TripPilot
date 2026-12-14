// Turns day assignments into a timed, chronological itinerary with every cost listed once.
import { guideForCity, itinerarySchema } from "@trippilot/shared/schemas";
import { haversineKm } from "../tools/geo.js";

const hhmm = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const stamp = (date, minutes) => `${date}T${hhmm(minutes)}:00+05:30`;
const clock = (iso) =>
  Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));

const EARLIEST = 7 * 60;
const SIGHTS_OPEN = 9 * 60;
const SIGHTS_CLOSE = 18 * 60;
const LUNCH_AT = 12 * 60 + 30;
const LATE = 22 * 60;

// Whole rupees, with the remainder on the last share so totals stay exact.
function split(total, parts) {
  const share = Math.floor(total / parts);
  return Array.from({ length: parts }, (_, i) =>
    i === parts - 1 ? total - share * (parts - 1) : share,
  );
}

const visitMinutes = ({ name }) =>
  /fort|zoo|beach|waterfall/i.test(name) ? 150 : 90;
const transferMinutes = (from, to) =>
  from ? 10 + Math.round(((haversineKm(from, to) * 1.3) / 20) * 6) * 10 : 30;

// Nearest-next ordering keeps each day's stops close together.
function nearestFirst(places) {
  const left = [...places];
  const route = left.splice(0, 1);
  while (left.length) {
    const from = route.at(-1);
    left.sort((a, b) => haversineKm(from, a) - haversineKm(from, b));
    route.push(left.shift());
  }
  return route;
}

// Places stops into one day's window; returns those that do not fit.
function fill(window, places) {
  let cursor = window.from;
  let previous = null;
  let lunched = cursor > LUNCH_AT + 60;
  const placed = [];
  const spare = [];
  for (const place of nearestFirst(places)) {
    let start = cursor + (previous ? transferMinutes(previous, place) : 0);
    const length = visitMinutes(place);
    const needsLunch = !lunched && start + length > LUNCH_AT;
    if (needsLunch) start = Math.max(start, LUNCH_AT) + 60;
    if (start + length > window.to) {
      spare.push(place);
      continue;
    }
    if (needsLunch) lunched = true;
    placed.push({ place, start, end: start + length });
    cursor = start + length;
    previous = place;
  }
  return { placed, spare };
}

export function makeItinerary(input, dates, visits) {
  const { request, breakdown, transport, stay, attractions } = input;
  const transit = transport?.options.find(
    ({ id }) => id === breakdown.selected.transportId,
  );
  const lodging = stay?.stays.find(
    ({ id }) => id === breakdown.selected.stayId,
  );
  const dishes = guideForCity(request.destination.city).dishes;
  const last = dates.length - 1;

  // Journey timing: flights add airport time on top of the flight itself.
  let departAt = 0;
  let journey = 0;
  if (transit) {
    departAt = Math.max(EARLIEST, clock(transit.departureAt));
    journey = transit.durationMinutes + (transit.mode === "flight" ? 150 : 0);
  }
  const arrival = departAt + journey;
  const arrivalDay = Math.min(last, Math.floor(arrival / 1440));
  const arrivalClock = arrival % 1440;
  const returnAt = Math.max(EARLIEST, Math.min(16 * 60, LATE - journey));

  const windows = dates.map((_, index) => {
    let from = SIGHTS_OPEN;
    let to = SIGHTS_CLOSE;
    if (index < arrivalDay) to = from;
    if (index === arrivalDay && transit)
      from = Math.max(from, arrivalClock + 60);
    if (index === last && transit) to = Math.min(to, returnAt - 60);
    return { from, to };
  });

  // Keep the requested day where it fits; otherwise move the stop to a freer day.
  const catalogue = new Map(attractions?.places.map((p) => [p.id, p]));
  const assigned = dates.map(() => []);
  const spare = [];
  for (const visit of visits) {
    const place = catalogue.get(visit.id);
    if (!place) continue;
    const day = visit.day - 1;
    if (fill(windows[day], [...assigned[day], place]).spare.length)
      spare.push(place);
    else assigned[day].push(place);
  }
  for (const place of spare) {
    const day = assigned
      .map((list, index) => ({ index, size: list.length }))
      .filter(({ size }) => size < 2)
      .sort((a, b) => a.size - b.size)
      .find(
        ({ index }) =>
          !fill(windows[index], [...assigned[index], place]).spare.length,
      );
    if (day) assigned[day.index].push(place);
  }
  const schedules = assigned.map((list, i) => fill(windows[i], list).placed);

  const stops = schedules.flat().length;
  const entry = stops ? split(breakdown.lines.entryFees, stops) : [];
  const food = split(breakdown.lines.food, dates.length);
  const local = split(breakdown.lines.localTravel, dates.length);
  const fares = split(breakdown.lines.transport, 2);
  let visited = 0;

  const days = dates.map((date, index) => {
    const items = [];
    const add = (key, title, { start, end, cost = 0, ids = [], included }) =>
      items.push({
        id: `${date}-${key}`,
        title,
        entityIds: ids,
        estimatedCost: cost,
        ...(start === undefined ? {} : { startTime: stamp(date, start) }),
        ...(end === undefined || end <= start
          ? {}
          : { endTime: stamp(date, Math.min(end, 23 * 60)) }),
        ...(included ? { costIncluded: true } : {}),
      });
    if (index === 0 && transit)
      add(
        transit.id,
        `Depart ${request.origin.city}: ${transit.name} to ${request.destination.city} (typical time, not a timetable)`,
        {
          start: departAt,
          end: arrival < 1440 ? arrival : undefined,
          cost: fares[0],
          ids: [transit.id],
        },
      );
    if (lodging && dates.length > 1 && index === arrivalDay)
      add(lodging.id, `Check in or drop bags: ${lodging.name}`, {
        start: transit ? Math.min(arrivalClock + 20, 23 * 60) : 13 * 60,
        cost: breakdown.lines.stay,
        ids: [lodging.id],
      });
    if (lodging && index === last && dates.length > 1)
      add(`out-${lodging.id}`, `Check out: ${lodging.name}`, {
        start: Math.max(6 * 60, Math.min(8 * 60 + 30, returnAt - 60)),
        ids: [lodging.id],
        included: true,
      });

    const dish = dishes[index % dishes.length];
    const lunchFirst = schedules[index].some((s) => s.start >= LUNCH_AT + 60);
    const inTransit =
      index < arrivalDay ||
      (index === arrivalDay && transit && arrivalClock > LUNCH_AT + 30);
    add(
      "day-food",
      inTransit
        ? "Meals on the journey"
        : `Lunch and daytime meals · try ${dish.name}`,
      {
        start:
          lunchFirst || (windows[index].from <= LUNCH_AT && !inTransit)
            ? LUNCH_AT
            : undefined,
        cost: Math.round(food[index] * 0.6),
      },
    );
    for (const { place, start, end } of schedules[index]) {
      add(place.id, `Visit ${place.name}`, {
        start,
        end,
        cost: entry[visited],
        ids: [place.id],
      });
      visited += 1;
    }
    const returning = index === last && transit;
    add("dinner", "Dinner and remaining meals", {
      start: returning
        ? undefined
        : Math.min(
            23 * 60,
            Math.max(
              19 * 60 + 30,
              index === arrivalDay ? arrivalClock + 60 : 0,
            ),
          ),
      cost: food[index] - Math.round(food[index] * 0.6),
    });
    if (local[index])
      add("local", "Local transport allowance", { cost: local[index] });
    if (returning)
      add(
        `return-${transit.id}`,
        `Return to ${request.origin.city}: ${transit.name} (fare assumed equal to outbound)`,
        {
          start:
            index === 0 ? Math.max(returnAt, arrival + 120) % 1440 : returnAt,
          end:
            index === 0
              ? undefined
              : returnAt + journey < 1440
                ? returnAt + journey
                : undefined,
          cost: fares[1],
          ids: [transit.id],
        },
      );
    if (lodging && index < last)
      add(`night-${lodging.id}`, `Night at ${lodging.name}`, {
        start:
          index < arrivalDay
            ? undefined
            : Math.min(
                23 * 60,
                Math.max(21 * 60, index === arrivalDay ? arrivalClock + 90 : 0),
              ),
        ids: [lodging.id],
        included: true,
      });

    // Chronological order; untimed allowances go last.
    items.sort((a, b) =>
      (a.startTime ?? "9999").localeCompare(b.startTime ?? "9999"),
    );
    return { date, items };
  });
  return itinerarySchema.parse({
    days,
    currency: breakdown.currency,
    estimatedTotal: days
      .flatMap(({ items }) => items)
      .reduce((sum, item) => sum + item.estimatedCost, 0),
  });
}

// Fare and duration estimates built only from the hand-edited config tables.
import { isoAt, plusMinutes } from "../../tools/dates.js";
import {
  BUS_CLASSES,
  CAB,
  LOCAL_TRANSPORT,
  RAIL_CAB,
  RAIL_CLASSES,
  SELF_DRIVE,
} from "./config.js";
import { coverageFor, ferryRoute } from "./feasibility.js";

const round = (value) => Math.round(value);
const money = (value) => Math.max(0, round(value));
const TYPICAL_DEPARTURE = "07:10";

function buildOption({
  id,
  mode,
  name,
  comfort,
  date,
  origin,
  destination,
  distanceKm,
  durationMinutes,
  pricePerTraveler,
  source,
}) {
  const departure = isoAt(date, TYPICAL_DEPARTURE);
  return {
    id,
    mode,
    name,
    origin,
    destination,
    departureAt: departure.toISOString(),
    arrivalAt: plusMinutes(departure, durationMinutes).toISOString(),
    durationMinutes,
    pricePerTraveler: money(pricePerTraveler),
    currency: "INR",
    comfort,
    priceIsEstimate: true,
    // We never claim a timetable: the time shown is a typical window.
    departureIsEstimate: true,
    distanceKm,
    source,
  };
}

export const cabFare = (distanceKm) =>
  CAB.baseFare + distanceKm * CAB.farePerKm;

export function trainEstimate({
  date,
  distanceKm,
  travelers,
  origin,
  destination,
  classId = "3ac",
}) {
  const railClass =
    RAIL_CLASSES.find((entry) => entry.id === classId) ?? RAIL_CLASSES[1];
  return buildOption({
    id: `train-${railClass.id}`,
    mode: "train",
    name: `${railClass.label} train`,
    comfort: railClass.comfort,
    date,
    origin,
    destination,
    distanceKm,
    durationMinutes: Math.max(
      40,
      round((distanceKm / railClass.speedKmh) * 60),
    ),
    pricePerTraveler: Math.max(
      railClass.minimumFare,
      distanceKm * railClass.farePerKm,
    ),
    source: `Rail fare table · ${railClass.label}`,
    travelers,
  });
}

export function railCabEstimate({
  date,
  distanceKm,
  travelers,
  origin,
  destination,
}) {
  const rail = trainEstimate({
    date,
    distanceKm,
    travelers,
    origin,
    destination,
  });
  return buildOption({
    id: "rail-cab",
    mode: "rail-cab",
    name: "3AC train + cab",
    comfort: "comfortable",
    date,
    origin,
    destination,
    distanceKm,
    durationMinutes: rail.durationMinutes + RAIL_CAB.extraMinutes,
    pricePerTraveler:
      rail.pricePerTraveler + cabFare(RAIL_CAB.lastMileKm) / travelers,
    source: "Rail fare table · 3AC + cab rate table",
    travelers,
  });
}

export function busEstimate({
  date,
  distanceKm,
  travelers,
  origin,
  destination,
  classId = "ac",
}) {
  const busClass =
    BUS_CLASSES.find((entry) => entry.id === classId) ?? BUS_CLASSES[1];
  return buildOption({
    id: `bus-${busClass.id}`,
    mode: "bus",
    name: busClass.label,
    comfort: busClass.comfort,
    date,
    origin,
    destination,
    distanceKm,
    durationMinutes: Math.max(45, round((distanceKm / busClass.speedKmh) * 60)),
    pricePerTraveler: Math.max(
      busClass.minimumFare,
      distanceKm * busClass.farePerKm,
    ),
    source: `Bus fare table · ${busClass.label}`,
    travelers,
  });
}

// A cab is priced per car, so the per-traveller share is what the plan uses.
export function cabEstimate({
  date,
  distanceKm,
  travelers,
  origin,
  destination,
}) {
  return buildOption({
    id: "cab",
    mode: "cab",
    name: CAB.label,
    comfort: "standard",
    date,
    origin,
    destination,
    distanceKm,
    durationMinutes: Math.max(30, round((distanceKm / CAB.speedKmh) * 60)),
    pricePerTraveler: cabFare(distanceKm) / travelers,
    source: "Cab rate table + road distance",
    travelers,
  });
}

export function selfDriveEstimate({
  date,
  distanceKm,
  travelers,
  origin,
  destination,
}) {
  const fuel =
    (distanceKm / SELF_DRIVE.mileageKmPerLitre) * SELF_DRIVE.fuelPerLitre;
  const tolls = (distanceKm / 100) * SELF_DRIVE.tollPer100Km;
  return buildOption({
    id: "self-drive",
    mode: "self-drive",
    name: SELF_DRIVE.label,
    comfort: "standard",
    date,
    origin,
    destination,
    distanceKm,
    durationMinutes: Math.max(
      30,
      round((distanceKm / SELF_DRIVE.speedKmh) * 60),
    ),
    pricePerTraveler: (fuel + tolls) / travelers,
    source: "Self-drive table · fuel, mileage and tolls",
    travelers,
  });
}

export function ferryEstimate({ from, to, date, origin, destination }) {
  const route = ferryRoute(from, to);
  if (!route) return null;
  return buildOption({
    id: `ferry-${route.from}-${route.to}`,
    mode: "ferry",
    name: route.name,
    comfort: "standard",
    date,
    origin,
    destination,
    distanceKm: 0,
    durationMinutes: route.durationMinutes,
    pricePerTraveler: route.pricePerTraveler,
    source: "Ferry route table",
  });
}

// Cheapest per-day local transport the destination tier supports.
export function localTransportFor(city) {
  const tier = coverageFor(city)?.tier ?? "tier-3";
  const table = LOCAL_TRANSPORT[tier] ?? LOCAL_TRANSPORT["tier-3"];
  const [mode, perDay] = Object.entries(table).sort(
    (left, right) => left[1] - right[1],
  )[0];
  return { tier, mode, perDay, options: table };
}

// A distance-based guess for domestic routes that have no sample fares.
export function flightEstimate({
  date,
  airKm,
  travelers,
  origin,
  destination,
}) {
  return buildOption({
    id: "flight-estimate",
    mode: "flight",
    name: "Economy flight (estimate, any airline)",
    comfort: "comfortable",
    date,
    origin,
    destination,
    distanceKm: airKm,
    durationMinutes: round((airKm / 650) * 60 + 40),
    pricePerTraveler: 2500 + airKm * 2.6,
    source: "Flight distance estimate",
    travelers,
  });
}

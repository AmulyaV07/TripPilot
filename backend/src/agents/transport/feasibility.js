// Pure feasibility rules: a mode is offered only where the tables allow it.
import { CITY_COVERAGE, FERRY_ROUTES, SELF_DRIVE } from "./config.js";

export const cityKey = (city) =>
  String(city ?? "")
    .trim()
    .toLocaleLowerCase();

export function coverageFor(city, table = CITY_COVERAGE) {
  return table[cityKey(city)] ?? null;
}

export const hasAirport = (city) => Boolean(coverageFor(city)?.airport);
export const hasRail = (city) => Boolean(coverageFor(city)?.rail);
export const hasBus = (city) => Boolean(coverageFor(city)?.bus);

export function ferryRoute(from, to) {
  const origin = cityKey(from);
  const destination = cityKey(to);
  return (
    FERRY_ROUTES.find(
      (route) =>
        (cityKey(route.from) === origin && cityKey(route.to) === destination) ||
        (cityKey(route.from) === destination && cityKey(route.to) === origin),
    ) ?? null
  );
}

export const ferryRouteExists = (from, to) => Boolean(ferryRoute(from, to));

export function selfDriveAllowed(distanceKm) {
  return (
    Number.isFinite(distanceKm) &&
    distanceKm > 0 &&
    distanceKm <= SELF_DRIVE.maxKm
  );
}

// Every mode that can actually be offered between these two cities.
export function feasibleModes({ originCity, destinationCity, distanceKm }) {
  const modes = [];
  if (hasAirport(originCity) && hasAirport(destinationCity)) {
    modes.push("flight");
  }
  if (hasRail(originCity) && hasRail(destinationCity)) {
    modes.push("train", "rail-cab");
  }
  if (hasBus(originCity) && hasBus(destinationCity)) modes.push("bus");
  // A cab can drive between any two geocoded places, if we know the distance.
  if (Number.isFinite(distanceKm) && distanceKm > 0) modes.push("cab");
  if (selfDriveAllowed(distanceKm)) modes.push("self-drive");
  if (ferryRouteExists(originCity, destinationCity)) modes.push("ferry");
  return modes;
}

export function modeIsFeasible({
  mode,
  originCity,
  destinationCity,
  distanceKm,
}) {
  return feasibleModes({ originCity, destinationCity, distanceKm }).includes(
    mode,
  );
}

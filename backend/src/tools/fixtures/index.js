// Loads the recorded tool fixtures and looks up cities by name.
import { readFileSync } from "node:fs";
import cities from "@trippilot/shared/fixtures/cities" with { type: "json" };

const read = (name) =>
  JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), "utf8"));

export const fixtures = {
  cities,
  flights: read("flights"),
  stays: read("stays"),
  attractions: read("attractions"),
  routes: read("routes"),
};

export function findCity(cities, name, country) {
  const needle = String(name).trim().toLowerCase();
  return cities.find(
    (entry) =>
      entry.city.toLowerCase() === needle &&
      (!country || entry.country.toLowerCase() === country.toLowerCase()),
  );
}

// Returns lodging categories by area with estimated nightly prices.
import { readFileSync } from "node:fs";
import { staysInputSchema, staysOutputSchema } from "@trippilot/shared/schemas";
import { defineTool } from "./tool.js";
import { findCity } from "./fixtures/index.js";
import { nightsBetween } from "./dates.js";

const hotels = JSON.parse(
  readFileSync(new URL("./fixtures/hotels.json", import.meta.url), "utf8"),
);
const ALIASES = { "new delhi": "delhi", bangalore: "bengaluru" };
// Rates are planning figures per tier, not the property's price.
const NIGHTLY = { budget: 1500, mid: 3200, comfort: 7500 };

function listedHotels({ city, coordinates }) {
  const key = city.city.split(",")[0].trim().toLowerCase();
  const rows = hotels[ALIASES[key] ?? key] ?? [];
  if (!coordinates) return [];
  return rows.map((row, index) => ({
    id: `stay-${(ALIASES[key] ?? key).replaceAll(" ", "-")}-${index}`,
    name: row.name,
    area: row.area,
    ...(Number.isFinite(row.lat) && row.lat && row.lng
      ? { lat: row.lat, lng: row.lng }
      : { ...coordinates, approximate: true }),
    perNightEstimate: NIGHTLY[row.tier],
    ...(row.url?.startsWith("https://") ? { url: row.url } : {}),
    source: "Wikivoyage listing (CC BY-SA)",
  }));
}

const CATEGORIES = [
  ["budget", "Budget guesthouse · city centre", 1200],
  ["mid", "Mid-range hotel · city centre", 2800],
  ["comfort", "Comfort hotel · city centre", 5500],
];

export function createStayTool({ fixtures }) {
  return defineTool({
    name: "stays",
    inputSchema: staysInputSchema,
    outputSchema: staysOutputSchema,
    async handler(query) {
      const city = findCity(
        fixtures.cities,
        query.city.city,
        query.city.country,
      );
      const group = fixtures.stays.find((entry) => entry.city === city?.city);
      // Categories, not properties: no availability or rate is claimed.
      const listed = listedHotels(query);
      const categories = listed.length
        ? listed
        : (group?.stays ??
          (query.coordinates
            ? CATEGORIES.map(([id, name, perNightEstimate]) => ({
                id: `stay-${id}`,
                name,
                area: "City centre",
                ...query.coordinates,
                perNightEstimate,
              }))
            : []));
      return {
        nights: nightsBetween(query.checkIn, query.checkOut),
        stays: categories.map((stay) => ({
          ...stay,
          currency: "INR",
          estimated: true,
          source: stay.source ?? "fixtures",
        })),
      };
    },
  });
}

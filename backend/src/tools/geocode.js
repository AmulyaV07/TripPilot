// Resolves city names against a local catalogue or Open-Meteo Geocoding.
import {
  cityQuerySchema,
  geocodeOutputSchema,
} from "@trippilot/shared/schemas";
import { z } from "zod";
import { defineTool } from "./tool.js";

const normalized = (value) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
const parts = (value) =>
  value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

function parseQuery({ city, country }) {
  const [name, ...context] = parts(city);
  return { name, context, country };
}

function contextMatches({ context, country }, fields, countries) {
  const available = new Set(fields.map(normalized));
  return (
    context.every((term) => available.has(normalized(term))) &&
    (!country ||
      countries.some((term) => normalized(term) === normalized(country)))
  );
}

const responseSchema = z.object({ results: z.array(z.unknown()).optional() });
const rowSchema = z.object({
  name: z.string().trim().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  country: z.string().optional(),
  country_code: z.string().optional(),
  admin1: z.string().optional(),
  admin2: z.string().optional(),
  population: z.number().optional(),
});
// Same-named places are only auto-resolved when one is clearly the largest.
const DOMINANT_POPULATION = 100_000;
const DOMINANT_RATIO = 8;

function dominant(entries) {
  if (entries.length < 2) return entries;
  const [first, second] = [...entries].sort(
    (left, right) => right.population - left.population,
  );
  // A metropolis needs a smaller lead (Hyderabad, India over Pakistan).
  const ratio = first.population >= 3_000_000 ? 3 : DOMINANT_RATIO;
  return first.population >= DOMINANT_POPULATION &&
    first.population >= ratio * Math.max(second.population, 1)
    ? [first]
    : entries;
}

export function createOpenMeteoGeocodeTool({ client, config }) {
  return defineTool({
    name: "geocode",
    inputSchema: cityQuerySchema,
    outputSchema: geocodeOutputSchema,
    async handler(input) {
      const query = parseQuery(input);
      if (!query.name) return { matches: [] };
      const url = new URL("/v1/search", config.GEOCODING_BASE_URL);
      url.search = new URLSearchParams({
        name: query.name,
        count: "20",
        language: "en",
        format: "json",
      });
      let cached = false;
      const body = await client.getJson(url, {
        headers: { accept: "application/json" },
        cacheKey: `geocode:${normalized(query.name)}`,
        ttlMs: Math.max(config.TOOL_CACHE_TTL_MS ?? 0, 86_400_000),
        validate: (json) => responseSchema.parse(json),
        onCache: () => {
          cached = true;
        },
      });
      const matches = new Map();
      for (const raw of body.results ?? []) {
        const parsed = rowSchema.safeParse(raw);
        if (!parsed.success) continue;
        const row = parsed.data;
        const fields = [row.admin2, row.admin1, row.country].filter(Boolean);
        const countries = [row.country, row.country_code].filter(Boolean);
        if (
          normalized(row.name) !== normalized(query.name) ||
          !contextMatches(query, fields, countries)
        )
          continue;
        const displayName = [
          ...new Set([row.name, row.admin1, row.country].filter(Boolean)),
        ].join(", ");
        if (!matches.has(normalized(displayName)))
          matches.set(normalized(displayName), {
            population: row.population ?? 0,
            match: {
              name: row.name,
              lat: row.latitude,
              lng: row.longitude,
              displayName,
              country: row.country,
              source: cached
                ? "open-meteo geocoding (cached)"
                : "open-meteo geocoding",
            },
          });
      }
      return {
        matches: dominant([...matches.values()]).map(({ match }) => match),
      };
    },
  });
}

export function createMockGeocodeTool({ fixtures }) {
  return defineTool({
    name: "geocode",
    inputSchema: cityQuerySchema,
    outputSchema: geocodeOutputSchema,
    handler(input) {
      const query = parseQuery(input);
      if (!query.name) return { matches: [] };
      const matches = fixtures.cities.filter(
        (entry) =>
          normalized(entry.city) === normalized(query.name) &&
          contextMatches(query, parts(entry.displayName).slice(1), [
            entry.country,
          ]),
      );
      return {
        matches: matches.map((match) => ({
          name: match.city,
          lat: match.lat,
          lng: match.lng,
          displayName: match.displayName,
          country: match.country,
          source: "fixtures",
        })),
      };
    },
  });
}

// Lists attractions through OpenTripMap with a fixture fallback.
import {
  UpstreamError,
  attractionsInputSchema,
  attractionsOutputSchema,
} from "@trippilot/shared/schemas";
import { defineTool } from "./tool.js";
import { z } from "zod";
import { haversineKm, nearestCity } from "./geo.js";

const featureSchema = z.object({
  properties: z.object({
    xid: z.string().min(1),
    name: z.string().trim().min(1),
    rate: z.coerce.number().min(2),
  }),
  geometry: z.object({
    coordinates: z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-90).max(90),
    ]),
  }),
});
const collectionSchema = z.object({ features: z.array(z.unknown()) });

function placesFor(fixtures, lat, lng, radiusMeters, destination) {
  const city = nearestCity(fixtures.cities, { lat, lng }, 55);
  if (
    !city ||
    (destination &&
      (city.city.toLowerCase() !== destination.city.toLowerCase() ||
        (destination.country &&
          city.country.toLowerCase() !== destination.country.toLowerCase())))
  )
    return [];
  const group = fixtures.attractions.find((entry) => entry.city === city.city);
  // Goa is a state-wide catalogue. City catalogues still require a local match.
  if (radiusMeters === 15000 && city.city === "Goa") return group?.places ?? [];
  if (city.distanceKm > 12) return [];
  return (group?.places ?? []).filter(
    (place) => haversineKm(place, { lat, lng }) <= radiusMeters / 1000,
  );
}

export function createAttractionsTool({ client, config, fixtures }) {
  return defineTool({
    name: "attractions",
    inputSchema: attractionsInputSchema,
    outputSchema: attractionsOutputSchema,
    async handler({ lat, lng, radiusMeters, destination }) {
      const curated = placesFor(fixtures, lat, lng, radiusMeters, destination);
      if (curated.length) return { places: curated, source: "fixtures" };
      try {
        const key = config.OPENTRIPMAP_KEY;
        if (!key) {
          throw new UpstreamError("attractions: OPENTRIPMAP_KEY is not set");
        }
        const url =
          `${config.ATTRACTIONS_BASE_URL}/0.1/en/places/radius` +
          `?radius=${radiusMeters}&lon=${lng}&lat=${lat}` +
          `&kinds=museums,fortifications,palaces,view_points,architecture&rate=2&limit=20&apikey=${encodeURIComponent(key)}`;
        let cached = false;
        const json = await client.getJson(url, {
          cacheKey: `attractions:${lat}:${lng}:${radiusMeters}`,
          ttlMs: config.TOOL_CACHE_TTL_MS,
          validate: (value) => collectionSchema.parse(value),
          onCache: () => {
            cached = true;
          },
        });
        const source = cached ? "opentripmap (cached)" : "opentripmap";
        const unique = new Map();
        for (const raw of json.features) {
          const feature = featureSchema.safeParse(raw);
          if (!feature.success) continue;
          const { properties, geometry } = feature.data;
          const [lng, lat] = geometry.coordinates;
          unique.set(properties.xid, {
            id: properties.xid,
            name: properties.name,
            lat,
            lng,
            type: "attraction",
            source,
          });
        }
        return { places: [...unique.values()].slice(0, 8), source };
      } catch (error) {
        if (!(error instanceof UpstreamError)) throw error;
        return { places: curated, source: "fixtures" };
      }
    },
  });
}

export function createMockAttractionsTool({ fixtures }) {
  return defineTool({
    name: "attractions",
    inputSchema: attractionsInputSchema,
    outputSchema: attractionsOutputSchema,
    handler({ lat, lng, radiusMeters, destination }) {
      return {
        places: placesFor(fixtures, lat, lng, radiusMeters, destination),
        source: "fixtures",
      };
    },
  });
}

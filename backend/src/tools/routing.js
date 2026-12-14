// Estimates routes through OSRM, curated fixtures or a haversine fallback.
import {
  UpstreamError,
  routeInputSchema,
  routeOutputSchema,
} from "@trippilot/shared/schemas";
import { z } from "zod";
import { defineTool } from "./tool.js";
import { haversineKm, nearestCity } from "./geo.js";

function fixtureRoute(fixtures, from, to) {
  const origin = nearestCity(fixtures.cities, from);
  const destination = nearestCity(fixtures.cities, to);
  if (!origin || !destination) return undefined;
  return fixtures.routes.find(
    (route) =>
      route.origin === origin.city && route.destination === destination.city,
  );
}

function estimateRoute(fixtures, from, to) {
  const known = fixtureRoute(fixtures, from, to);
  if (known) {
    return {
      distanceKm: known.distanceKm,
      durationMinutes: known.durationMinutes,
      estimated: true,
      source: "fixtures",
    };
  }
  const distanceKm = haversineKm(from, to);
  return {
    distanceKm,
    durationMinutes: Math.round((distanceKm / 55) * 60),
    estimated: true,
    source: "haversine",
  };
}

const routeSchema = z.object({
  routes: z
    .array(
      z.object({
        distance: z.number().nonnegative(),
        duration: z.number().nonnegative(),
      }),
    )
    .min(1),
});

export function createRoutingTool({ client, config, fixtures }) {
  return defineTool({
    name: "routing",
    inputSchema: routeInputSchema,
    outputSchema: routeOutputSchema,
    async handler({ from, to }) {
      try {
        const url =
          `${config.ROUTING_BASE_URL}/route/v1/driving/` +
          `${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
        let cached = false;
        const json = await client.getJson(url, {
          cacheKey: `route:${from.lat},${from.lng}:${to.lat},${to.lng}`,
          ttlMs: config.TOOL_CACHE_TTL_MS,
          validate: (value) => routeSchema.parse(value),
          onCache: () => {
            cached = true;
          },
        });
        const route = json?.routes?.[0];
        if (!route) throw new UpstreamError("routing: no route returned");
        return {
          distanceKm: Math.round(Number(route.distance) / 100) / 10,
          durationMinutes: Math.round(Number(route.duration) / 60),
          estimated: false,
          source: cached ? "osrm (cached)" : "osrm",
        };
      } catch (error) {
        if (!(error instanceof UpstreamError)) throw error;
        return estimateRoute(fixtures, from, to);
      }
    },
  });
}

export function createMockRoutingTool({ fixtures }) {
  return defineTool({
    name: "routing",
    inputSchema: routeInputSchema,
    outputSchema: routeOutputSchema,
    handler({ from, to }) {
      return estimateRoute(fixtures, from, to);
    },
  });
}

// Wires the tool layer for demo mode or live mode.
import { UpstreamError } from "@trippilot/shared/schemas";
import { createCache } from "../resilience/cache.js";
import { createCircuitBreaker } from "../resilience/circuit-breaker.js";
import { createResilientClient } from "../resilience/http.js";
import { fixtures as defaultFixtures } from "./fixtures/index.js";
import {
  createAttractionsTool,
  createMockAttractionsTool,
} from "./attractions.js";
import { createFlightTool } from "./flights.js";
import {
  createMockGeocodeTool,
  createOpenMeteoGeocodeTool,
} from "./geocode.js";
import { createMockRoutingTool, createRoutingTool } from "./routing.js";
import { createStayTool } from "./stays.js";
import {
  createMockWeatherTool,
  createWatchForecast,
  createWeatherTool,
} from "./weather.js";
import { createFoodGuideTool } from "./guide.js";
import { createWikipediaAttractionsTool } from "./wikipedia.js";
import { createEventsTool, createMockEventsTool } from "./events.js";

export function createMockToolset({ fixtures = defaultFixtures } = {}) {
  return {
    mode: "demo",
    geocode: createMockGeocodeTool({ fixtures }),
    weather: createMockWeatherTool(),
    attractions: createMockAttractionsTool({ fixtures }),
    routing: createMockRoutingTool({ fixtures }),
    flights: createFlightTool({ fixtures }),
    stays: createStayTool({ fixtures }),
    events: createMockEventsTool(),
    food: createFoodGuideTool(),
  };
}

export function createLiveToolset({
  config,
  fixtures = defaultFixtures,
  fetchImpl = globalThis.fetch,
  logger,
  sleep,
  random,
  now,
}) {
  const makeClient = (options = {}) =>
    createResilientClient({
      fetchImpl,
      logger,
      sleep,
      random,
      timeoutMs: config.HTTP_TIMEOUT_MS,
      retries: config.HTTP_RETRIES,
      baseDelayMs: config.HTTP_BACKOFF_MS,
      breaker: createCircuitBreaker({
        failureThreshold: config.BREAKER_FAILURE_THRESHOLD,
        cooldownMs: config.BREAKER_COOLDOWN_MS,
        now,
      }),
      cache: createCache({ ttlMs: config.TOOL_CACHE_TTL_MS, now }),
      ...options,
    });
  const client = makeClient();
  const publicData = config.LIVE_TRAVEL_DATA !== false;
  const geocode = createMockGeocodeTool({ fixtures });
  const remoteGeocode = createOpenMeteoGeocodeTool({ client, config });
  const weather = createWeatherTool({ client, config });
  const attractions =
    publicData && config.OPENTRIPMAP_KEY
      ? createAttractionsTool({ client: makeClient(), config, fixtures })
      : createMockAttractionsTool({ fixtures });
  const wikipedia = publicData
    ? createWikipediaAttractionsTool({ client: makeClient(), config })
    : null;
  return {
    mode: "live",
    client,
    estimateFlights: publicData,
    geocode: {
      ...geocode,
      async run(input) {
        if (!publicData) return geocode.run(input);
        let failure;
        try {
          const remote = await remoteGeocode.run(input);
          if (remote.matches.length) return remote;
        } catch (error) {
          if (!(error instanceof UpstreamError)) throw error;
          failure = error;
        }
        const local = await geocode.run(input);
        if (local.matches.length || !failure) return local;
        throw failure;
      },
    },
    weather: publicData
      ? {
          ...weather,
          forecast: createWatchForecast({
            client: makeClient({ retries: 1 }),
            config,
            now,
          }),
        }
      : {
          ...weather,
          async run() {
            throw new UpstreamError("Public weather lookups are disabled");
          },
        },
    attractions: {
      ...attractions,
      async run(input) {
        // A configured OpenTripMap key wins; otherwise Wikipedia, then the catalogue.
        if (publicData && config.OPENTRIPMAP_KEY) {
          const keyed = await attractions.run(input);
          if (keyed.places.length) return keyed;
        }
        if (wikipedia) {
          try {
            const live = await wikipedia.run(input);
            if (live.places.length) return live;
          } catch (error) {
            if (!(error instanceof UpstreamError)) throw error;
          }
        }
        return attractions.run(input);
      },
    },
    routing:
      publicData && config.LIVE_ROAD_ROUTING
        ? createRoutingTool({
            client: makeClient({ minIntervalMs: 1100, retries: 0 }),
            config,
            fixtures,
          })
        : createMockRoutingTool({ fixtures }),
    flights: createFlightTool({ fixtures }),
    stays: createStayTool({ fixtures }),
    food: createFoodGuideTool(),
    events:
      publicData && config.TICKETMASTER_API_KEY
        ? createEventsTool({ client: makeClient(), config })
        : undefined,
  };
}

export function createToolset(options) {
  return options.config.DEMO_MODE
    ? createMockToolset(options)
    : createLiveToolset(options);
}

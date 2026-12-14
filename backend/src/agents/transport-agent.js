// Offers every feasible way to travel, each one honestly labelled as estimated.
import {
  planningInputSchema,
  transportAgentOutputSchema,
} from "@trippilot/shared/schemas";
import { haversineKm } from "../tools/geo.js";
import { defineAgent } from "./agent.js";
import {
  busEstimate,
  cabEstimate,
  ferryEstimate,
  flightEstimate,
  railCabEstimate,
  selfDriveEstimate,
  trainEstimate,
} from "./transport/estimates.js";
import { feasibleModes } from "./transport/feasibility.js";
import { rankTransportOptions } from "./transport/ranking.js";

const MAX_OPTIONS = 8;
// Roads are longer than the straight line; used only when routing is down.
const ROAD_FACTOR = 1.25;

export function createTransportAgent({ tools, recorder }) {
  return defineAgent({
    name: "transport",
    inputSchema: planningInputSchema,
    outputSchema: transportAgentOutputSchema,
    critical: true,
    async handler({ request, origin, destination }) {
      let route = null;
      try {
        recorder.record("routing");
        route = await tools.routing.run({
          from: { lat: origin.lat, lng: origin.lng },
          to: { lat: destination.lat, lng: destination.lng },
        });
      } catch {
        route = null;
      }
      const distanceKm =
        route?.distanceKm ??
        Math.round(haversineKm(origin, destination) * ROAD_FACTOR);
      const cities = {
        origin: {
          city: request.origin.city,
          country: request.origin.country,
        },
        destination: {
          city: request.destination.city,
          country: request.destination.country,
        },
      };
      const context = {
        date: request.departureDate,
        distanceKm,
        travelers: request.travelers,
        ...cities,
      };
      const modes = feasibleModes({
        originCity: request.origin.city,
        destinationCity: request.destination.city,
        distanceKm,
      });
      const options = [];
      if (modes.includes("flight")) {
        let searched = false;
        try {
          recorder.record("flights");
          const flights = await tools.flights.run({
            origin: request.origin,
            destination: request.destination,
            date: request.departureDate,
            travelers: request.travelers,
          });
          // Flight fixtures provide at most two indicative options.
          options.push(...flights.options.slice(0, 2));
          searched = true;
        } catch {
          // A flight provider being down must not hide trains and buses.
        }
        const airKm = Math.round(haversineKm(origin, destination));
        const domestic = origin.country === destination.country;
        // Only fills a gap in a search that worked, never a failed one.
        if (
          tools.estimateFlights &&
          searched &&
          !options.some((option) => option.mode === "flight") &&
          domestic &&
          airKm > 350
        )
          options.push(flightEstimate({ ...context, airKm }));
      }
      if (modes.includes("train")) options.push(trainEstimate(context));
      if (modes.includes("rail-cab")) options.push(railCabEstimate(context));
      if (modes.includes("bus")) options.push(busEstimate(context));
      if (modes.includes("cab")) options.push(cabEstimate(context));
      if (modes.includes("self-drive"))
        options.push(selfDriveEstimate(context));
      if (modes.includes("ferry")) {
        const ferry = ferryEstimate({
          from: request.origin.city,
          to: request.destination.city,
          ...context,
        });
        if (ferry) options.push(ferry);
      }

      const offered = options.slice(0, MAX_OPTIONS);
      return {
        options: offered,
        picks: rankTransportOptions(offered),
        route,
        source:
          `Estimated fares · ${route?.source ?? "straight-line distance estimate"}` +
          (offered.some((option) => option.id.startsWith("flt-"))
            ? " + flight fixtures"
            : ""),
      };
    },
  });
}

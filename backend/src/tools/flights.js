// Returns indicative flight options from curated fixtures only.
import {
  flightsInputSchema,
  flightsOutputSchema,
} from "@trippilot/shared/schemas";
import { defineTool } from "./tool.js";
import { findCity } from "./fixtures/index.js";
import { isoAt, plusMinutes } from "./dates.js";

export function createFlightTool({ fixtures }) {
  return defineTool({
    name: "flights",
    inputSchema: flightsInputSchema,
    outputSchema: flightsOutputSchema,
    handler(query) {
      const origin = findCity(
        fixtures.cities,
        query.origin.city,
        query.origin.country,
      );
      const destination = findCity(
        fixtures.cities,
        query.destination.city,
        query.destination.country,
      );
      if (!origin || !destination) {
        return { options: [], indicative: true, source: "fixtures" };
      }
      const route = fixtures.flights.find(
        (entry) =>
          entry.origin === origin.city &&
          entry.destination === destination.city,
      );
      const options = (route?.options ?? []).map((option) => {
        const departureAt = isoAt(query.date, option.departTime);
        return {
          id: option.id,
          mode: "flight",
          name: option.name,
          origin: { city: origin.city, country: origin.country },
          destination: { city: destination.city, country: destination.country },
          departureAt: departureAt.toISOString(),
          arrivalAt: plusMinutes(
            departureAt,
            option.durationMinutes,
          ).toISOString(),
          durationMinutes: option.durationMinutes,
          pricePerTraveler: option.pricePerTraveler,
          currency: "INR",
          comfort: "comfortable",
          priceIsEstimate: true,
          departureIsEstimate: true,
          source: "Flight fixtures (indicative)",
        };
      });
      return { options, indicative: true, source: "fixtures" };
    },
  });
}

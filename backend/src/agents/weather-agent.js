// Forecasts the trip dates at the destination. Optional for a run.
import {
  forecastAgentInputSchema,
  weatherAgentOutputSchema,
} from "@trippilot/shared/schemas";
import { defineAgent } from "./agent.js";

export function createWeatherAgent({ tools, recorder }) {
  return defineAgent({
    name: "weather",
    inputSchema: forecastAgentInputSchema,
    outputSchema: weatherAgentOutputSchema,
    async handler({ request, destination }) {
      recorder.record("weather");
      return tools.weather.run({
        lat: destination.lat,
        lng: destination.lng,
        startDate: request.departureDate,
        endDate: request.returnDate,
      });
    },
  });
}

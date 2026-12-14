// Finds places to sleep in the destination. Critical for a run.
import {
  stayAgentInputSchema,
  stayAgentOutputSchema,
} from "@trippilot/shared/schemas";
import { defineAgent } from "./agent.js";

export function createStayAgent({ tools, recorder }) {
  return defineAgent({
    name: "stay",
    inputSchema: stayAgentInputSchema,
    outputSchema: stayAgentOutputSchema,
    critical: true,
    async handler({ request, destination, includeMapped }) {
      recorder.record("stays");
      return tools.stays.run({
        city: { city: destination.name, country: destination.country },
        coordinates: { lat: destination.lat, lng: destination.lng },
        includeMapped,
        checkIn: request.departureDate,
        checkOut: request.returnDate,
        travelers: request.travelers,
      });
    },
  });
}

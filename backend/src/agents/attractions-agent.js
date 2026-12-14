// Collects places worth visiting at the destination. Optional for a run.
import {
  attractionsAgentOutputSchema,
  destinationInputSchema,
} from "@trippilot/shared/schemas";
import { defineAgent } from "./agent.js";

export function createAttractionsAgent({ tools, recorder }) {
  return defineAgent({
    name: "attractions",
    inputSchema: destinationInputSchema,
    outputSchema: attractionsAgentOutputSchema,
    async handler({ destination }) {
      recorder.record("attractions");
      return tools.attractions.run({
        lat: destination.lat,
        lng: destination.lng,
        destination: { city: destination.name, country: destination.country },
      });
    },
  });
}

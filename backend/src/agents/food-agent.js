// Gives destination-specific dining and experience guidance without a model call.
import {
  attractionsOutputSchema,
  destinationInputSchema,
} from "@trippilot/shared/schemas";
import { defineAgent } from "./agent.js";

export function createFoodAgent({ tools, recorder }) {
  return defineAgent({
    name: "food",
    inputSchema: destinationInputSchema,
    outputSchema: attractionsOutputSchema,
    async handler({ destination }) {
      recorder.record("food");
      if (!tools.food) return { places: [], source: "Dining lookup disabled" };
      return tools.food.run({
        lat: destination.lat,
        lng: destination.lng,
        city: destination.name,
      });
    },
  });
}

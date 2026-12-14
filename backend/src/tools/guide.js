// Serves curated, clearly labelled food, lodging-area and experience guidance.
import { defineTool } from "./tool.js";
import {
  attractionsInputSchema,
  attractionsOutputSchema,
  guideForCity,
} from "@trippilot/shared/schemas";
import { z } from "zod";

export function createFoodGuideTool() {
  return defineTool({
    name: "food",
    inputSchema: attractionsInputSchema
      .pick({ lat: true, lng: true })
      .extend({ city: z.string().min(1) }),
    outputSchema: attractionsOutputSchema,
    handler({ city }) {
      const guide = guideForCity(city);
      return { places: [], source: guide.label, guide };
    },
  });
}

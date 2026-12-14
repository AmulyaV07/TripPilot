// Verifies an itinerary against tool data. Plain code: it cannot invent facts.
import {
  criticInputSchema,
  criticOutputSchema,
} from "@trippilot/shared/schemas";
import { formatIssues } from "../lib/validation.js";
import {
  buildEntityIndex,
  checkBudget,
  checkDuplicates,
  checkCoverage,
  checkDates,
  checkEntities,
  checkTimes,
  checkTransportMode,
  checkWeather,
} from "./critic/checks.js";

const RETURN_LEG_WARNING = {
  code: "COVERAGE",
  message: "The itinerary does not list a return journey",
};

export function createCriticAgent() {
  return {
    name: "critic",
    run(input) {
      const parsed = criticInputSchema.safeParse(input);
      if (!parsed.success) {
        return {
          status: "failed",
          data: null,
          errors: [
            {
              name: "ValidationError",
              code: "INVALID_REQUEST",
              message: `critic: ${formatIssues(parsed.error)}`,
              retryable: false,
            },
          ],
        };
      }

      const {
        request,
        breakdown,
        transport,
        stay,
        attractions,
        weather,
        itinerary,
      } = parsed.data;
      const index = buildEntityIndex({ transport, stay, attractions, weather });
      const violations = [
        ...checkEntities(itinerary, index),
        ...checkTimes(itinerary),
        ...checkDuplicates(itinerary, index),
        ...checkDates(request, itinerary),
        ...checkBudget(breakdown, itinerary),
        ...checkCoverage({ request, breakdown, itinerary, stay }),
        ...checkTransportMode({ request, breakdown, transport }),
      ];
      const warnings = [
        // A round trip lists the chosen transport twice.
        ...(itinerary.days
          .flatMap((day) => day.items)
          .filter((item) =>
            item.entityIds.includes(breakdown.selected.transportId),
          ).length < 2
          ? [RETURN_LEG_WARNING]
          : []),
        ...checkWeather(
          itinerary,
          weather?.source === "fixtures" ? null : weather,
        ),
      ];

      return {
        status: "ok",
        data: criticOutputSchema.parse({
          passed: violations.length === 0,
          violations,
          warnings,
        }),
        errors: [],
      };
    },
  };
}

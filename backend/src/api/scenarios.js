// Demo-only scenario setup: it is ignored completely outside DEMO_MODE.
import { UpstreamError } from "@trippilot/shared/schemas";
import { createMockLlm } from "../llm/llm.js";

export const DEMO_SCENARIOS = Object.freeze([
  "happy",
  "atlantis",
  "past_date",
  "weather_down",
  "transport_down",
  "budget_too_low",
  "hallucination",
]);

// A plan whose only flaw is a hotel no tool returned.
function inventedHotelItinerary() {
  const stayNight = (index) => ({
    id: `s${index}`,
    title: "Stay at the approved hotel",
    entityIds: ["stay-goa-palolem"],
    estimatedCost: 0,
  });
  return {
    days: [
      {
        date: "2027-02-01",
        items: [
          {
            id: "d1-flight",
            title: "Fly to Goa",
            entityIds: ["flt-blr-goi-qp1401"],
            estimatedCost: 3650,
          },
          {
            id: "d1-fake",
            title: "Hotel Atlantis Grand",
            entityIds: ["hotel-atlantis-grand"],
            estimatedCost: 0,
          },
          {
            id: "d1-stay",
            title: "Check in to the approved stay",
            entityIds: ["stay-goa-palolem"],
            estimatedCost: 7600,
          },
        ],
      },
      { date: "2027-02-02", items: [stayNight(2)] },
      { date: "2027-02-03", items: [stayNight(3)] },
      { date: "2027-02-04", items: [stayNight(4)] },
      {
        date: "2027-02-05",
        items: [
          {
            id: "d5-return",
            title: "Return home",
            entityIds: ["flt-blr-goi-qp1401"],
            estimatedCost: 0,
          },
        ],
      },
    ],
    currency: "INR",
    estimatedTotal: 11250,
  };
}

function breakTool(tools, name) {
  return {
    ...tools,
    [name]: {
      ...tools[name],
      run: async () => {
        throw new UpstreamError(`${name} is unavailable (demo scenario)`);
      },
    },
  };
}

// Returns the input, toolset and LLM this scenario needs.
export function scenarioSetup({ scenario, demoMode, input, tools }) {
  if (!demoMode || !scenario || scenario === "happy") {
    return { scenario: demoMode ? "happy" : null, input, tools, llm: null };
  }
  switch (scenario) {
    case "atlantis":
      return {
        scenario,
        input: { ...input, destination: { city: "Atlantis" } },
        tools,
        llm: null,
      };
    case "past_date":
      return {
        scenario,
        input: {
          ...input,
          departureDate: "2020-01-10",
          returnDate: "2020-01-14",
        },
        tools,
        llm: null,
      };
    case "weather_down":
      return { scenario, input, tools: breakTool(tools, "weather"), llm: null };
    case "transport_down":
      return { scenario, input, tools: breakTool(tools, "flights"), llm: null };
    case "budget_too_low":
      return { scenario, input: { ...input, budget: 2000 }, tools, llm: null };
    case "hallucination":
      return {
        scenario,
        input,
        tools,
        llm: createMockLlm({
          script: [
            { kind: "valid", itinerary: inventedHotelItinerary() },
            { kind: "grounded" },
          ],
        }),
      };
    default:
      return { scenario: demoMode ? "happy" : null, input, tools, llm: null };
  }
}

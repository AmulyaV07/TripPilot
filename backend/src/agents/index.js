// Wires the four Phase 4 specialist agents.
import { createFoodAgent } from "./food-agent.js";
import { createAttractionsAgent } from "./attractions-agent.js";
import { createStayAgent } from "./stay-agent.js";
import { createTransportAgent } from "./transport-agent.js";
import { createWeatherAgent } from "./weather-agent.js";

export const AGENT_NAMES = [
  "transport",
  "stay",
  "weather",
  "attractions",
  "food",
];

export function createAgents({ tools, recorder }) {
  return {
    transport: createTransportAgent({ tools, recorder }),
    stay: createStayAgent({ tools, recorder }),
    weather: createWeatherAgent({ tools, recorder }),
    attractions: createAttractionsAgent({ tools, recorder }),
    food: createFoodAgent({ tools, recorder }),
  };
}

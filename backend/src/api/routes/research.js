// Runs existing destination specialists independently of itinerary scheduling.
import {
  researchQuerySchema,
  researchResultSchema,
} from "@trippilot/shared/schemas";
import { createAttractionsAgent } from "../../agents/attractions-agent.js";
import { createFoodAgent } from "../../agents/food-agent.js";
import { createStayAgent } from "../../agents/stay-agent.js";
import { createWeatherAgent } from "../../agents/weather-agent.js";
import { createRecorder } from "../../graph/graph.js";

const agents = {
  attractions: createAttractionsAgent,
  food: createFoodAgent,
  stay: createStayAgent,
  weather: createWeatherAgent,
};

const failure = (status, problem) => ({ status, problem });

export async function runResearch(input, tools) {
  const started = performance.now();
  let matches;
  try {
    ({ matches } = await tools.geocode.run(input.destination));
  } catch {
    return failure(503, {
      code: "PLACE_LOOKUP_UNAVAILABLE",
      userMessage: "City lookup couldn’t finish. Try again shortly.",
    });
  }
  if (!matches.length) {
    return failure(422, {
      code: "PLACE_NOT_FOUND",
      userMessage: "Check the city name or include its state and country.",
    });
  }
  if (matches.length > 1) {
    return failure(409, {
      code: "PLACE_AMBIGUOUS",
      userMessage: "Choose which location you mean.",
      choices: [...new Set(matches.map(({ displayName }) => displayName))],
    });
  }
  const [destination] = matches;
  const agent = agents[input.kind]({ tools, recorder: createRecorder() });
  const result = await agent.run({
    destination,
    includeMapped: input.kind === "stay",
    request: {
      departureDate: input.startDate,
      returnDate: input.endDate,
      travelers: input.travelers,
    },
  });
  if (result.status === "failed") {
    return failure(503, {
      code: "RESEARCH_UNAVAILABLE",
      userMessage: "This agent couldn’t get usable results. Try again shortly.",
    });
  }
  return {
    status: 200,
    result: researchResultSchema.parse({
      kind: input.kind,
      location: destination,
      durationMs: Math.round(performance.now() - started),
      data: result.data,
    }),
  };
}

export function registerResearchRoutes(app, { tools }) {
  app.post("/api/research", async (request, reply) => {
    const parsed = researchQuerySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        code: "INVALID_RESEARCH",
        userMessage: "Check the destination, dates and number of travelers.",
      });
    }
    const { status, result, problem } = await runResearch(parsed.data, tools);
    return reply.code(status).send(result ?? problem);
  });
}

// Routes a short travel conversation to grounded destination research.
import { z } from "zod";
import {
  assistantQuerySchema,
  assistantReplySchema,
  researchKindSchema,
  researchQuerySchema,
} from "@trippilot/shared/schemas";
import { runResearch } from "./research.js";

const classifierSchema = z.object({
  kind: researchKindSchema.nullable(),
  city: z.string().nullable(),
});
const questions = {
  food: /\b(restaurants?|food|dining|eat|dinner|lunch|breakfast|caf[eé]s?|vegetarian)\b/i,
  weather: /\b(weather|forecast|rain|temperature|umbrella|pack)\b/i,
  stay: /\b(hotels?|hostels?|stays?|accommodation|lodging)\b/i,
  attractions:
    /\b(attractions?|sights?|sightseeing|visit|places|things to do|see|explore)\b/i,
};
const resultNames = {
  food: "Dining research",
  weather: "Weather research",
  stay: "Accommodation research",
  attractions: "Attractions research",
};

function cityMention(message) {
  return (
    message.match(
      /\b(?:in|near|around)\s+([\p{L}][\p{L}\s,.'’-]*?)(?=\s+(?:this|next|today|tomorrow|on|from|for|between|with)\b|[?!\d]|$)/iu,
    )?.[1] ??
    message.match(
      /\b(?:trip to|going to|visiting|visit)\s+([\p{L}][\p{L}\s,.'’-]*?)(?=\s+(?:this|next|today|tomorrow|on|from|for|between|with)\b|[?!\d]|$)/iu,
    )?.[1]
  )
    ?.trim()
    .replace(/[.,]+$/, "");
}

async function classify(message, llm) {
  if (llm?.provider !== "ollama") return null;
  try {
    const { text } = await llm.complete({
      system:
        "Classify a travel request for a tool. Return kind and an exact city phrase copied from the user, or null. Never answer the request.",
      prompt: message,
      schema: classifierSchema,
      maxTokens: 72,
      timeoutMs: 8000,
      waitForSlot: false,
    });
    return classifierSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

function datesFor(message, kind, clock) {
  const explicit = message.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
  const [start, end] = explicit;
  if (kind === "stay") return { startDate: start, endDate: end };
  if (start) return { startDate: start, endDate: end ?? start };
  const day = (offset) =>
    new Date(clock() + offset * 86_400_000).toISOString().slice(0, 10);
  if (/\btomorrow\b/i.test(message))
    return { startDate: day(1), endDate: day(1) };
  return {
    startDate: day(0),
    endDate: day(/\btoday\b/i.test(message) ? 0 : 6),
  };
}

export function registerAssistantRoutes(app, { tools, llm, clock }) {
  app.post("/api/assistant", async (request, reply) => {
    const parsed = assistantQuerySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        code: "INVALID_QUESTION",
        userMessage: "Enter a travel question of up to 600 characters.",
      });
    }
    const { message, context = {} } = parsed.data;
    const respond = (message, next = context, extra) =>
      assistantReplySchema.parse({ message, context: next, ...extra });
    const selected = context.choices?.find((choice) => choice === message);
    const requestedKind = Object.keys(questions).find((kind) =>
      questions[kind].test(message),
    );
    const plan = /\b(plan|itinerary)\b/i.test(message);
    const inferred =
      requestedKind || context.kind || plan
        ? null
        : await classify(message, llm);
    const inferredCity =
      inferred?.city &&
      message.toLocaleLowerCase().includes(inferred.city.toLocaleLowerCase())
        ? inferred.city
        : undefined;
    const city =
      selected ??
      cityMention(message) ??
      inferredCity ??
      (!requestedKind && context.kind && !context.city && message.length <= 100
        ? message
        : context.city);
    const kind = requestedKind ?? inferred?.kind ?? context.kind;
    const next = { city, kind };
    if (plan && city) {
      return respond(
        "Open the planner to add your dates, origin and budget.",
        next,
        { planCity: city },
      );
    }
    if (!kind) {
      return respond(
        "I can look up restaurants, attractions, weather or accommodation. What would you like to find?",
        next,
      );
    }
    if (!city)
      return respond(
        "Which city? Include the state or country if it shares its name with another place.",
        next,
      );
    const input = researchQuerySchema.safeParse({
      kind,
      destination: { city },
      ...(kind === "stay" || kind === "weather"
        ? datesFor(message, kind, clock)
        : {}),
      travelers: Number(
        message.match(
          /\b(\d{1,2})\s+(?:travelers|travellers|guests|adults|people)\b/i,
        )?.[1] ?? 1,
      ),
    });
    if (!input.success) {
      return respond(
        kind === "stay"
          ? "Send your check-in and checkout dates as YYYY-MM-DD to YYYY-MM-DD. Include the number of travelers if it’s more than one."
          : "Send the dates in YYYY-MM-DD format, starting with the earlier date. Use a range of 32 days or fewer.",
        next,
      );
    }
    const { result, problem } = await runResearch(input.data, tools);
    if (problem) {
      return respond(problem.userMessage, {
        ...next,
        ...(problem.choices ? { choices: problem.choices.slice(0, 10) } : {}),
        ...(problem.code === "PLACE_NOT_FOUND" ? { city: undefined } : {}),
      });
    }
    return respond(
      `${resultNames[kind]} for ${result.location.displayName}.`,
      next,
      { result },
    );
  });
}

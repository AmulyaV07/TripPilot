// Defines the graph nodes: validate, resolve places, four agents, join, budget loop.
import {
  finalPlanSchema,
  GateFailure,
  ValidationError,
  tripRequestSchema,
} from "@trippilot/shared/schemas";
import { createBudgetAgent } from "../agents/budget-agent.js";
import { computeBreakdown, formatMoney } from "../agents/budget/costs.js";
import { createAgents } from "../agents/index.js";
import { createCriticAgent } from "../agents/critic-agent.js";
import { createLocalPlanner } from "../agents/local-planner.js";
import { createPlannerAgent } from "../agents/planner-agent.js";
import { fromStageError } from "../lib/stage-error.js";
import { eachDate } from "../tools/dates.js";
import { formatIssues } from "../lib/validation.js";
import { runStage } from "./stage.js";

async function resolveCity(tools, recorder, city, field) {
  recorder.record("geocode");
  const location = { field, choices: [] };
  let matches;
  try {
    ({ matches } = await tools.geocode.run(city));
  } catch {
    throw new GateFailure(
      `Location lookup is unavailable for your ${field}. Try again shortly.`,
      {
        code: "GEOCODING_UNAVAILABLE",
        location,
      },
    );
  }
  if (!matches.length) {
    throw new GateFailure(
      `Could not resolve ${field} "${city.city}". Check the spelling or add a state and country.`,
      {
        unknownEntity: true,
        location,
      },
    );
  }
  if (matches.length > 1) {
    throw new GateFailure(`Choose which ${field} you mean.`, {
      code: "AMBIGUOUS_LOCATION",
      location: {
        field,
        choices: matches.map(({ displayName }) => displayName),
      },
    });
  }
  return matches[0];
}

function cheapestOption(options) {
  return options.reduce(
    (best, option) =>
      !best || option.pricePerTraveler < best.pricePerTraveler ? option : best,
    null,
  );
}

function summarize(agentName, data) {
  if (agentName === "transport") {
    return data.options.length
      ? `${data.options.length} transport options`
      : "No transport options for this route";
  }
  if (agentName === "stay") {
    return data.stays.length
      ? `${data.stays.length} stays over ${data.nights} nights`
      : data.mappedStays?.length
        ? `${data.mappedStays.length} mapped hotels · check rates with the property`
        : "Check accommodation options for this destination";
  }
  if (agentName === "weather") {
    return `${data.days.length} forecast days`;
  }
  if (data.guide) return `${data.guide.dishes.length} local dishes to try`;
  return data.places.length
    ? `${data.places.length} places found`
    : "No places found nearby";
}

const travelPreferences = ({ data: { request } }) =>
  [
    request.interests && `Interests: ${request.interests}`,
    request.dietary && `Diet: ${request.dietary}`,
    request.travelStyle && `Style: ${request.travelStyle}`,
  ]
    .filter(Boolean)
    .join(". ") || undefined;

export function createNodes({ tools, recorder, clock, llm, ledger }) {
  const agents = createAgents({ tools, recorder });
  const budgetAgent = createBudgetAgent();
  const plannerAgent =
    llm?.provider === "ollama"
      ? createLocalPlanner({ llm })
      : createPlannerAgent({ llm });
  const criticAgent = createCriticAgent();

  const budgetInput = (state, replanCount = state.replanCount) => ({
    request: state.data.request,
    transport: state.data.agents?.transport?.data ?? null,
    stay: state.data.agents?.stay?.data ?? null,
    attractions: state.data.agents?.attractions?.data ?? null,
    replanCount,
  });

  const validateRequest = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "validate-request",
      clock,
      work: () => {
        const parsed = tripRequestSchema.safeParse(state.input);
        if (!parsed.success) {
          throw new ValidationError(
            `Invalid trip request: ${formatIssues(parsed.error)}`,
          );
        }
        return {
          state: { data: { request: parsed.data } },
          summary: `${parsed.data.origin.city} to ${parsed.data.destination.city}`,
        };
      },
    });

  const resolvePlaces = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "resolve-places",
      clock,
      work: async () => {
        const request = state.data.request;
        const origin = await resolveCity(
          tools,
          recorder,
          request.origin,
          "origin",
        );
        const destination = await resolveCity(
          tools,
          recorder,
          request.destination,
          "destination",
        );
        if (origin.lat === destination.lat && origin.lng === destination.lng) {
          throw new ValidationError(
            "Origin and destination resolved to the same place.",
          );
        }
        const sameName =
          origin.name.toLowerCase() === destination.name.toLowerCase() &&
          origin.country === destination.country;
        const forPlanning = (match) => ({
          city: sameName ? match.displayName : match.name,
          country: match.country,
        });
        return {
          state: {
            data: {
              origin,
              destination,
              request: {
                ...request,
                origin: forPlanning(origin),
                destination: forPlanning(destination),
              },
            },
          },
          summary: `${origin.displayName} (${origin.source}) → ${destination.displayName} (${destination.source})`,
        };
      },
    });

  const agentNode = (agent) => (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: agent.name,
      clock,
      work: async () => {
        const result = await agent.run({
          request: state.data.request,
          origin: state.data.origin,
          destination: state.data.destination,
        });
        const failed = result.status === "failed";
        const agentData = failed
          ? { status: "degraded", data: null, errors: result.errors }
          : result;
        if (failed && agent.critical) {
          throw fromStageError(result.errors[0]);
        }
        const places = result.data?.places ?? [];
        return {
          state: {
            data: { agents: { [agent.name]: agentData } },
          },
          status: failed ? "degraded" : result.status,
          summary: failed
            ? agent.name === "food"
              ? "Dining provider unavailable"
              : `${agent.name} unavailable: ${result.errors[0].message}`
            : [
                summarize(agent.name, result.data),
                result.data.source ??
                  (agent.name === "stay" && result.data.stays.length
                    ? "sample nightly estimates"
                    : null),
              ]
                .filter(Boolean)
                .join(" · "),
          events:
            agent.name === "attractions" && places.length
              ? [{ type: "places.found", runId: state.runId, places }]
              : [],
        };
      },
    });

  const joinAgents = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "join-agents",
      clock,
      work: () => {
        if (state.failure) return {};
        const { request } = state.data;
        const agentsData = state.data.agents;
        const transport = agentsData.transport?.data ?? { options: [] };
        const stay = agentsData.stay?.data ?? { stays: [], nights: 1 };
        const weather = agentsData.weather?.data ?? null;
        const attractions = agentsData.attractions?.data ?? null;

        const cheapest = cheapestOption(transport.options);
        const cheapestStay = stay.stays[0];
        const flightTotal = cheapest
          ? cheapest.pricePerTraveler * request.travelers
          : 0;
        const stayTotal = cheapestStay
          ? cheapestStay.perNightEstimate * stay.nights
          : 0;
        const offers = {
          flights: transport,
          stays: stay,
          weather,
          attractions,
          totalCost: flightTotal + stayTotal,
        };

        const missing = [];
        if (!transport.options.length) missing.push("no transport options");
        if (!stay.stays.length) missing.push("no stays");
        if (missing.length) {
          return {
            state: { data: { offers } },
            status: "degraded",
            summary: `Partial plan: ${missing.join(", ")}`,
          };
        }
        return {
          state: { data: { offers } },
          summary: `${summarize("transport", transport)}, ${summarize("stay", stay)}`,
        };
      },
    });

  const budget = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "budget",
      clock,
      work: async () => {
        const result = await budgetAgent.run(budgetInput(state));
        if (result.status === "failed") throw fromStageError(result.errors[0]);
        const { breakdown, status } = result.data;
        const fits = status === "ok";
        return {
          state: { data: { budget: result.data } },
          status: fits ? "ok" : "degraded",
          summary: fits
            ? `Within budget: ${formatMoney(breakdown.total, breakdown.currency)} of ${formatMoney(breakdown.budget, breakdown.currency)}`
            : `Over by ${formatMoney(breakdown.total - breakdown.budget, breakdown.currency)} on attempt ${state.replanCount + 1}`,
        };
      },
    });

  const relaxSelection = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "relax-selection",
      clock,
      work: () => {
        const next = state.replanCount + 1;
        const suggestion = state.data.budget?.feedback?.suggestions[0];
        return {
          state: { replanCount: next },
          summary: `Re-plan ${next} of 2: ${suggestion ?? "use the cheapest options"}`,
        };
      },
    });

  const finalizeFailure = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "finalize-failure",
      clock,
      work: () => {
        if (state.data.critic && !state.data.critic.passed) {
          const summary = state.data.critic.violations
            .map((entry) => `${entry.code}: ${entry.message}`)
            .join("; ");
          throw new GateFailure(`Plan rejected after 2 critiques: ${summary}`, {
            code: "CRITIQUES_EXHAUSTED",
          });
        }
        const { breakdown } = state.data.budget;
        const cheapest = computeBreakdown({
          ...budgetInput(state, 2),
          replanCount: 2,
        });
        const overBy = cheapest.total - breakdown.budget;
        throw new GateFailure(
          `Over budget by ${formatMoney(overBy, breakdown.currency)} for a ${formatMoney(
            breakdown.budget,
            breakdown.currency,
          )} budget after 2 re-plans; cheapest achievable total is ${formatMoney(
            cheapest.total,
            breakdown.currency,
          )}`,
          { budgetExceeded: true },
        );
      },
    });

  const planner = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "planner",
      clock,
      work: async () => {
        const result = await plannerAgent.run(
          {
            request: state.data.request,
            breakdown: state.data.budget.breakdown,
            transport: state.data.agents?.transport?.data ?? null,
            stay: state.data.agents?.stay?.data ?? null,
            weather: state.data.agents?.weather?.data ?? null,
            attractions: state.data.agents?.attractions?.data ?? null,
            preferences: state.preferences ?? travelPreferences(state),
            violations:
              state.data.critic?.passed === false
                ? state.data.critic.violations.map(
                    (entry) => `${entry.code}: ${entry.message}`,
                  )
                : undefined,
          },
          { runBudget: state.runBudget },
        );
        if (result.status === "failed") {
          throw fromStageError(result.errors[0]);
        }
        const { itinerary, trace } = result.data;
        return {
          state: {
            data: { planner: result.data },
            runBudget: result.runBudget,
          },
          events: [{ type: "itinerary.ready", runId: state.runId, itinerary }],
          status: result.status,
          summary: trace.source
            ? [
                `${itinerary.days.length} days planned · ${trace.source}`,
                trace.fallbackReason,
              ]
                .filter(Boolean)
                .join(" · ")
            : `${itinerary.days.length} days planned with ${trace.promptVersion} (${trace.llmCalls} LLM call(s)${trace.repaired ? ", repaired" : ""})`,
        };
      },
    });

  const critic = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "critic",
      clock,
      work: () => {
        const result = criticAgent.run({
          request: state.data.request,
          breakdown: state.data.budget.breakdown,
          transport: state.data.agents?.transport?.data ?? null,
          stay: state.data.agents?.stay?.data ?? null,
          attractions: state.data.agents?.attractions?.data ?? null,
          weather: state.data.agents?.weather?.data ?? null,
          itinerary: state.data.planner.itinerary,
        });
        if (result.status === "failed") {
          throw fromStageError(result.errors[0]);
        }
        const { passed, violations, warnings } = result.data;
        const repairs = [
          ...(state.data.repairs ?? []),
          ...violations.map((entry) => ({
            code: entry.code,
            message: entry.message,
          })),
        ];
        return {
          state: { data: { critic: result.data, repairs } },
          status: passed ? "ok" : "failed",
          summary: passed
            ? `Plan verified with ${warnings.length} warning(s)`
            : `Rejected: ${[...new Set(violations.map((entry) => entry.code))].join(", ")}`,
        };
      },
    });

  const revisePlan = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "revise-plan",
      clock,
      work: () => {
        const { violations } = state.data.critic;
        return {
          state: { critiqueCount: state.critiqueCount + 1 },
          summary: `Critique ${state.critiqueCount + 1} of 2: ${violations.length} violation(s) sent back`,
        };
      },
    });

  const finalizeSuccess = (state, config) =>
    runStage({
      state,
      config,
      ledger,
      name: "finalize-success",
      clock,
      work: () => {
        const { planner, budget, critic } = state.data;
        const missing = [];
        const weather = state.data.agents?.weather?.data;
        const tripDates = eachDate(
          state.data.request.departureDate,
          state.data.request.returnDate,
        );
        if (!weather || weather.days.length < tripDates.length)
          missing.push("weather");
        if (!state.data.agents?.attractions?.data?.places?.length)
          missing.push("attractions");
        if (!state.data.agents?.transport?.data?.options?.length) {
          missing.push("transport options");
        }
        if (!state.data.agents?.stay?.data?.stays?.length)
          missing.push("stays");
        const partial =
          missing.length > 0 || Boolean(planner.trace.fallbackReason);
        const status = partial ? "partial" : "complete";
        const { origin, destination, agents: results } = state.data;
        const transport = results.transport?.data;
        const attractions = results.attractions?.data;
        const researchSource = (source) =>
          source === "fixtures" ? "Local city catalogue" : source;
        const routeSource = transport?.route?.source;
        const distanceSource =
          routeSource === "fixtures"
            ? "sample route distance"
            : routeSource?.startsWith("osrm")
              ? routeSource.replace(
                  "osrm",
                  "OSRM · © OpenStreetMap contributors",
                )
              : "straight-line distance estimate";
        const sourceLabels = {
          research: [
            ...new Set([origin.source, destination.source].map(researchSource)),
          ].join(" / "),
          weather:
            weather?.source === "fixtures"
              ? "Synthetic sample weather"
              : weather?.days.length
                ? weather.days.length < tripDates.length
                  ? `${weather.source} · ${weather.days.length} of ${tripDates.length} trip days`
                  : weather.source
                : weather?.forecastWindow
                  ? `Forecasts through ${weather.forecastWindow.to}`
                  : "Unavailable",
          attractions: attractions?.places?.length
            ? attractions.source === "fixtures"
              ? "Curated local catalogue"
              : attractions.source
            : "Unavailable",
          transport: transport?.options?.length
            ? `Estimated fares · ${distanceSource}`
            : "Unavailable",
          food: results.food?.data?.source ?? "Unavailable",
          accommodation: results.stay?.data?.stays?.length
            ? results.stay.data.stays[0].source === "fixtures"
              ? "Lodging categories with sample nightly estimates"
              : "Hotels listed on Wikivoyage · nightly rates are estimates"
            : "Lodging rates are outside the estimate",
          planner:
            planner.trace.source ??
            (llm.id === "mock"
              ? "Scripted demo planner"
              : (llm.id ?? "Configured planner")),
        };
        return {
          state: {
            data: {
              final: finalPlanSchema.parse({
                itinerary: planner.itinerary,
                guide: results.food?.data?.guide,
                breakdown: budget.breakdown,
                assumptions: budget.breakdown.assumptions,
                warnings: critic?.warnings ?? [],
                repairs: state.data.repairs ?? [],
                status,
                missing,
                sources: sourceLabels,
                plannerFallback: planner.trace.fallbackReason,
              }),
            },
          },
          status: partial ? "degraded" : "ok",
          summary: missing.length
            ? `${status} plan: ${planner.itinerary.days.length} days, missing ${missing.join(", ")}`
            : `${status} plan: ${planner.itinerary.days.length} days`,
        };
      },
    });

  return {
    validateRequest,
    resolvePlaces,
    transport: agentNode(agents.transport),
    stay: agentNode(agents.stay),
    weather: agentNode(agents.weather),
    attractions: agentNode(agents.attractions),
    food: agentNode(agents.food),
    joinAgents,
    budget,
    relaxSelection,
    finalizeFailure,
    planner,
    critic,
    revisePlan,
    finalizeSuccess,
  };
}

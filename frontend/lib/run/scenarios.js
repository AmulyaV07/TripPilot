// Provides scenarios frontend utilities.
import { runStreamEventSchema } from "@trippilot/shared/schemas";
import { fixturePlaces } from "../mock/fixtures";
const start = (runId, stage) => ({
  type: "stage.started",
  runId,
  stage,
});
const complete = (runId, stage, status, durationMs, summary) => ({
  type: "stage.completed",
  runId,
  stage,
  status,
  durationMs,
  summary,
});
function successfulPrefix(runId) {
  return [
    {
      type: "run.started",
      runId,
      summary: "Planning a 3-day Bengaluru to Goa trip for two.",
    },
    start(runId, "validation"),
    complete(runId, "validation", "ok", 18, "Request and budget are valid."),
    start(runId, "geocoding"),
    complete(
      runId,
      "geocoding",
      "ok",
      240,
      "Bengaluru and Goa coordinates confirmed.",
    ),
    start(runId, "transport"),
    complete(
      runId,
      "transport",
      "ok",
      680,
      "Two indicative transport options found.",
    ),
    start(runId, "stay"),
    complete(runId, "stay", "ok", 520, "Three stays found in Panaji."),
    start(runId, "weather"),
    complete(
      runId,
      "weather",
      "ok",
      310,
      "Forecast is available for all three days.",
    ),
    start(runId, "attractions"),
    complete(
      runId,
      "attractions",
      "ok",
      430,
      "Four places match the relaxed pace.",
    ),
    { type: "places.found", runId, places: fixturePlaces },
  ];
}
function successSuffix(runId, status = "ok") {
  const events = [
    start(runId, "budget"),
    complete(
      runId,
      "budget",
      "ok",
      32,
      "Estimated total is ₹14,100 of ₹15,000.",
    ),
    start(runId, "planner"),
    complete(
      runId,
      "planner",
      "ok",
      840,
      "Three day plans reference verified places.",
    ),
    {
      type: "message.delta",
      runId,
      text: "Your Goa plan is ready, with costs kept within budget.",
    },
    {
      type: "itinerary.ready",
      runId,
      itinerary: {
        currency: "INR",
        estimatedTotal: 14100,
        days: [
          {
            date: "2027-01-18",
            items: [
              {
                id: "day1-arrive",
                title: "Arrive and explore Fontainhas",
                entityIds: ["place-fontainhas", "stay-hosteller"],
                estimatedCost: 4600,
              },
            ],
          },
          {
            date: "2027-01-19",
            items: [
              {
                id: "day2-heritage",
                title: "Dona Paula and Old Goa",
                entityIds: ["place-dona-paula", "place-mangueshi"],
                estimatedCost: 3500,
              },
            ],
          },
          {
            date: "2027-01-20",
            items: [
              {
                id: "day3-miramar",
                title: "Miramar and return journey",
                entityIds: ["place-miramar", "transport-vasco-express"],
                estimatedCost: 6000,
              },
            ],
          },
        ],
      },
    },
    start(runId, "critic"),
    complete(
      runId,
      "critic",
      "ok",
      160,
      "Every itinerary entity ID exists in tool output.",
    ),
    start(runId, "finalize"),
    complete(runId, "finalize", "ok", 12, "Plan published to the trip."),
    {
      type: "run.completed",
      runId,
      status,
      totalCost: 14100,
      budgetUsed: 0.94,
    },
  ];
  const itinerary = events.find(
    (event) => event.type === "itinerary.ready",
  )?.itinerary;
  events.push({
    type: "done",
    runId,
    status: status === "ok" ? "complete" : "partial",
    result: {
      status,
      final: {
        itinerary,
        status: status === "ok" ? "complete" : "partial",
        missing: status === "ok" ? [] : ["weather"],
        warnings: [],
        repairs: [],
      },
      budget: {
        currency: "INR",
        budget: 15000,
        travelers: 2,
        nights: 3,
        days: 4,
        mode: "best-value",
        selected: {
          transportId: null,
          transportMode: null,
          stayId: "stay-hosteller",
        },
        localTransport: { tier: "tier-2", mode: "metro", perDay: 120 },
        lines: {
          transport: 7300,
          stay: 4500,
          food: 1200,
          localTravel: 600,
          entryFees: 300,
        },
        subtotal: 13900,
        buffer: 200,
        total: 14100,
        assumptions: {
          foodPerDayPerTraveler: 600,
          localTravelPerDay: 300,
          entryFeePerAttraction: 150,
          maxPaidAttractions: 2,
          bufferPercent: 0.05,
        },
      },
      warnings: [],
    },
  });
  return events;
}
export function runScenarioEvents(scenario, runId) {
  const prefix = successfulPrefix(runId);
  let events;
  switch (scenario) {
    case "happy":
      events = [...prefix, ...successSuffix(runId)];
      break;
    case "atlantis":
      events = [
        ...prefix.slice(0, 4),
        complete(
          runId,
          "geocoding",
          "failed",
          190,
          'Could not resolve destination "Atlantis".',
        ),
        {
          type: "run.failed",
          runId,
          reason: "GateFailure",
          message:
            'Destination "Atlantis" was not found. Later stages were skipped.',
        },
      ];
      break;
    case "past_date":
      events = [
        prefix[0],
        start(runId, "validation"),
        complete(
          runId,
          "validation",
          "failed",
          4,
          "Departure date cannot be in the past.",
        ),
        {
          type: "run.failed",
          runId,
          reason: "ValidationError",
          message: "Departure date cannot be in the past.",
        },
      ];
      break;
    case "weather_down":
      prefix.splice(
        10,
        1,
        complete(
          runId,
          "weather",
          "degraded",
          301,
          "Weather provider is unavailable; plan continues without forecast.",
        ),
      );
      events = [...prefix, ...successSuffix(runId, "partial")];
      break;
    case "transport_down":
      events = [
        ...prefix.slice(0, 6),
        complete(
          runId,
          "transport",
          "failed",
          1200,
          "Transport provider timed out after retries.",
        ),
        {
          type: "run.failed",
          runId,
          reason: "UpstreamError",
          message:
            "Transport options could not be loaded. Later stages were skipped.",
        },
      ];
      break;
    case "budget_too_low":
      events = [
        ...prefix,
        start(runId, "budget"),
        complete(
          runId,
          "budget",
          "degraded",
          45,
          "Plan estimate ₹18,400 exceeds ₹15,000; re-plan 1 of 2.",
        ),
        {
          type: "message.delta",
          runId,
          text: "Reducing stay and activity costs (re-plan 1 of 2).",
        },
        start(runId, "planner"),
        complete(
          runId,
          "planner",
          "ok",
          460,
          "Re-plan 1 selects a lower-cost stay and activities.",
        ),
        start(runId, "budget"),
        complete(
          runId,
          "budget",
          "degraded",
          42,
          "Estimate ₹16,800 still exceeds ₹15,000; re-plan 2 of 2.",
        ),
        {
          type: "message.delta",
          runId,
          text: "Making the final budget repair (re-plan 2 of 2).",
        },
        start(runId, "planner"),
        complete(
          runId,
          "planner",
          "ok",
          430,
          "Re-plan 2 removes optional paid activities.",
        ),
        start(runId, "budget"),
        complete(
          runId,
          "budget",
          "failed",
          38,
          "Estimate remains ₹16,200 after 2 re-plans.",
        ),
        {
          type: "run.failed",
          runId,
          reason: "GateFailure",
          message:
            "Budget gate rejected the plan: ₹16,200 remains above the ₹15,000 limit after 2 re-plans.",
        },
      ];
      break;
    case "hallucination":
      events = [
        ...prefix,
        start(runId, "budget"),
        complete(
          runId,
          "budget",
          "ok",
          30,
          "Estimated total is ₹14,100 of ₹15,000.",
        ),
        start(runId, "planner"),
        complete(runId, "planner", "ok", 620, "Initial itinerary drafted."),
        start(runId, "critic"),
        complete(
          runId,
          "critic",
          "degraded",
          115,
          "One unsupported place reference rejected; requesting one repair.",
        ),
        {
          type: "message.delta",
          runId,
          text: "I found one unsupported place and am repairing the plan once.",
        },
        start(runId, "planner"),
        complete(
          runId,
          "planner",
          "ok",
          390,
          "Repaired plan uses only returned place IDs.",
        ),
        ...successSuffix(runId).filter(
          (event) =>
            (event.type !== "stage.started" &&
              event.type !== "stage.completed") ||
            (event.type === "stage.started" &&
              event.stage !== "budget" &&
              event.stage !== "planner") ||
            (event.type === "stage.completed" &&
              event.stage !== "budget" &&
              event.stage !== "planner"),
        ),
      ];
      break;
  }
  return events.map((event) => runStreamEventSchema.parse(event));
}

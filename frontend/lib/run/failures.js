// Turns typed run failures into the failure panel copy.

export const FAILURE_GUIDANCE = {
  INVALID_REQUEST: {
    title: "The trip details need a change",
    change: [
      "Use dates in the future with the return on or after the departure.",
      "Keep the budget above zero.",
    ],
  },
  AMBIGUOUS_LOCATION: {
    title: "More than one location matches",
    change: ["Choose a match or add a state and country to the city name."],
  },
  GEOCODING_UNAVAILABLE: {
    title: "Location lookup is temporarily unavailable",
    change: ["Try the same trip again in a minute."],
  },
  UNKNOWN_ENTITY: {
    title: "We couldn't find that place",
    change: [
      "Check the spelling of the origin and destination.",
      "Try a larger nearby city when a small town is not found.",
    ],
  },
  BUDGET_EXCEEDED: {
    title: "The trip doesn't fit the budget",
    change: [
      "Raise the budget or shorten the trip.",
      "Choose fewer paid activities to fit the budget.",
    ],
  },
  PLANNER_INVALID_OUTPUT: {
    title: "We couldn't write the plan",
    change: ["Try planning the trip again."],
  },
  RUN_LIMIT: {
    title: "The planning took too long",
    change: ["Try again, or simplify the trip."],
  },
  CRITIQUES_EXHAUSTED: {
    title: "The plan couldn't be verified",
    change: [
      "Try planning again; we'll use only verified places.",
      "Remove unusual requests that we can't find data for.",
    ],
  },
  UPSTREAM_FAILURE: {
    title: "A travel provider is unavailable",
    change: [
      "Try again in a minute.",
      "Change the dates or the destination to avoid the unavailable provider.",
    ],
  },
  CIRCUIT_OPEN: {
    title: "A provider is paused after repeated issues",
    change: ["Wait about thirty seconds before trying again."],
  },
};

const DEFAULT_GUIDANCE = {
  title: "The plan couldn't be completed",
  change: ["Try the same trip again."],
};

export function describeFailure(failure) {
  if (!failure) return DEFAULT_GUIDANCE;
  const guidance =
    FAILURE_GUIDANCE[failure.code ?? failure.reason] ?? DEFAULT_GUIDANCE;
  return { title: guidance.title, change: guidance.change };
}

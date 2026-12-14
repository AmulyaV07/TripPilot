// Maps backend stage names onto the five friendly tracker stages.
export const TRACKER_STAGES = [
  {
    key: "understanding",
    index: 0,
    label: "Understanding your trip",
    children: ["validation", "geocoding"],
  },
  {
    key: "finding-transport",
    index: 1,
    label: "Finding ways to get there",
    children: ["transport"],
  },
  {
    key: "choosing-stay",
    index: 2,
    label: "Choosing places to stay",
    children: ["stay"],
  },
  {
    key: "picking-activities",
    index: 3,
    label: "Checking weather and places to visit",
    children: ["weather", "attractions"],
  },
  {
    key: "checking-budget",
    index: 4,
    label: "Building and reviewing the itinerary",
    children: ["budget", "planner", "critic", "finalize"],
  },
];

// Rows the reducer tracks, in display order (detailed stages).
export const RUN_STAGES = [
  "validation",
  "geocoding",
  "transport",
  "stay",
  "weather",
  "attractions",
  "food",
  "budget",
  "planner",
  "critic",
  "finalize",
];

// Backend names that map to our detailed stages.
const BACKEND_TO_DETAILED = {
  "validate-request": "validation",
  "resolve-places": "geocoding",
  "fan-out": "validation",
  validation: "validation",
  geocoding: "geocoding",
  transport: "transport",
  stay: "stay",
  weather: "weather",
  attractions: "attractions",
  "join-agents": "attractions",
  budget: "budget",
  "relax-selection": "budget",
  planner: "planner",
  critic: "critic",
  "revise-plan": "planner",
  finalize: "finalize",
  "finalize-success": "finalize",
  "finalize-failure": "finalize",
};

export function mapStage(name) {
  return BACKEND_TO_DETAILED[name] ?? name;
}

export function stageIndexFor(name) {
  const mapped = mapStage(name);
  const group = TRACKER_STAGES.find(
    (stage) => stage.key === mapped || stage.children?.includes(mapped),
  );
  return group ? group.index : -1;
}

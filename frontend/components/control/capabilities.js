// The twelve connected capabilities and where each one lives.
export const CAPABILITIES = [
  ["AI Trip Planner", "Day-by-day plan from two cities", "/app/plan", "Ollama"],
  ["Destination Research", "Landmarks from Wikipedia", "/app/explore", "API"],
  ["Weather Intelligence", "Open-Meteo forecast", "/app/weather", "API"],
  [
    "Transport Advisor",
    "Modes, times, return cost",
    "/app/control?view=transport",
    "Rules",
  ],
  [
    "Accommodation Advisor",
    "Named hotels with estimated rates",
    "/app/stays",
    "Rules",
  ],
  ["Food & Dining", "Local dishes and costs", "/app/dining", "Curated"],
  [
    "Events & Experiences",
    "Cultural ideas and festivals",
    "/app/control?view=events",
    "Curated",
  ],
  [
    "Budget Optimizer",
    "Full estimate and savings",
    "/app/control?view=budget",
    "Rules",
  ],
  [
    "Route & Schedule",
    "Timed, ordered stops",
    "/app/control?view=schedule",
    "Rules + Ollama",
  ],
  [
    "Critic & Validation",
    "Chronology, cost and data checks",
    "/app/control?view=critic",
    "Rules",
  ],
  ["Travel Monitoring", "Rain watches and alerts", "/app/agents", "API"],
  [
    "Agent Control Center",
    "Real LangGraph execution trace",
    "/app/control",
    "Trace",
  ],
].map(([title, detail, to, kind]) => ({ title, detail, to, kind }));

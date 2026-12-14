// Picks the data source: the agent API by default, the offline mock with VITE_DEMO_MODE=1.
import { AgentApiClient } from "./agent-client";
import { MockApiClient } from "./mock-client";
export * from "./types";
// `npm run dev` sets VITE_DEMO_MODE=0 so the real pipeline is the default.
export const demoMode = import.meta.env.VITE_DEMO_MODE !== "0";
export const apiClient = demoMode ? new MockApiClient() : new AgentApiClient();
export const scenarioDropdownVisible =
  demoMode || import.meta.env.VITE_DEMO_SCENARIOS === "1";

// Defines the LangGraph state channels for one planning run.
import { Annotation } from "@langchain/langgraph";

const concat = (left = [], right = []) => left.concat(right ?? []);
const replace = (_left, right) => right;
// Parallel agent branches each write one agent key, so merge that map by key.
const merge = (left = {}, right = {}) => {
  const merged = { ...left, ...right };
  if (left.agents || right.agents) {
    merged.agents = { ...(left.agents ?? {}), ...(right.agents ?? {}) };
  }
  return merged;
};

export const PlanningState = Annotation.Root({
  runId: Annotation({ reducer: replace, default: () => "run-local" }),
  input: Annotation({ reducer: replace, default: () => null }),
  stages: Annotation({ reducer: concat, default: () => [] }),
  events: Annotation({ reducer: concat, default: () => [] }),
  data: Annotation({ reducer: merge, default: () => ({}) }),
  replanCount: Annotation({ reducer: replace, default: () => 0 }),
  runBudget: Annotation({ reducer: replace, default: () => null }),
  critiqueCount: Annotation({ reducer: replace, default: () => 0 }),
  preferences: Annotation({ reducer: replace, default: () => null }),
  failure: Annotation({ reducer: replace, default: () => null }),
});

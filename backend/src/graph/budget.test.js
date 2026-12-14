// Tests the budget stage: within budget, one re-plan, the two-re-plan cap.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMockToolset } from "../tools/index.js";
import { runPlan } from "./graph.js";

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-04",
  travelers: 2,
};

const fiveDayTrip = { ...trip, travelers: 1, returnDate: "2027-02-05" };
const stageNames = (result) => result.stages.map((stage) => stage.name);

describe("budget stage", () => {
  it("passes a trip that fits at the first attempt", async () => {
    const result = await runPlan({
      input: { ...trip, budget: 25000 },
      tools: createMockToolset(),
    });

    expect(result.status).toBe("ok");
    const budget = result.data.budget;
    expect(budget.status).toBe("ok");
    expect(budget.breakdown.total).toBeLessThanOrEqual(25000);
    expect(budget.breakdown.assumptions.bufferPercent).toBe(0.1);
    expect(budget.breakdown.selected.stayId).toBe("stay-goa-fontainhas");
    // The cheapest feasible mode wins, and it carries its table as the source.
    expect(budget.breakdown.selected.transportId).toBe("train-3ac");
    expect(budget.breakdown.selected.transportMode).toBe("train");
    expect(stageNames(result)).not.toContain("relax-selection");
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
  });

  it("fixes a slightly over-budget trip with one re-plan", async () => {
    const result = await runPlan({
      input: { ...fiveDayTrip, budget: 14800 },
      tools: createMockToolset(),
    });

    const relaxes = result.stages.filter(
      (stage) => stage.name === "relax-selection",
    );
    expect(relaxes).toHaveLength(1);
    expect(result.status).toBe("ok");
    expect(result.replanCount).toBe(1);
    expect(result.data.budget.status).toBe("ok");
    expect(result.data.budget.breakdown.selected.stayId).toBe(
      "stay-goa-palolem",
    );
    expect(result.data.budget.breakdown.total).toBe(13006);
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
  });

  it("fails after exactly two re-plans and reports the cheapest total", async () => {
    const result = await runPlan({
      input: { ...fiveDayTrip, budget: 2000 },
      tools: createMockToolset(),
    });

    const budgetAttempts = result.stages.filter(
      (stage) => stage.name === "budget",
    );
    const relaxes = result.stages.filter(
      (stage) => stage.name === "relax-selection",
    );
    expect(budgetAttempts).toHaveLength(3);
    expect(relaxes).toHaveLength(2);
    expect(result.status).toBe("failed");
    expect(result.failure).toMatchObject({
      name: "GateFailure",
      code: "BUDGET_EXCEEDED",
    });
    expect(result.failure.message).toContain("11,796");
    expect(result.failure.message).toContain("11,796");
    expect(result.data.budget.breakdown.total).toBe(11796);
    expect(stageNames(result)).toContain("finalize-failure");
    expect(result.events.at(-1)).toMatchObject({
      type: "run.failed",
      reason: "GateFailure",
    });
  });

  it("keeps every budget assumption in the constants file", async () => {
    const source = [
      "backend/src/agents/budget-agent.js",
      "backend/src/agents/budget/costs.js",
    ]
      .map((path) => readFileSync(path, "utf8"))
      .join("\n");

    expect(source).not.toMatch(/langchain|langgraph|llm|gemini|openai/i);
    expect(source).toContain("BUDGET_ASSUMPTIONS");
  });
});

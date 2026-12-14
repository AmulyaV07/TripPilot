// Tests the planner stage: valid output, one repair, rejection and run caps.
import { describe, expect, it } from "vitest";
import { createMockLlm } from "../llm/llm.js";
import { createMockToolset } from "../tools/index.js";
import { runPlan } from "./graph.js";

const trip = {
  origin: { city: "Bengaluru", country: "India" },
  destination: { city: "Goa", country: "India" },
  departureDate: "2027-02-01",
  returnDate: "2027-02-05",
  travelers: 1,
  budget: 30000,
};

const plan = (llm, extra = {}) =>
  runPlan({ input: trip, tools: createMockToolset(), llm, ...extra });

describe("planner stage", () => {
  it("plans a grounded itinerary from tool data", async () => {
    const llm = createMockLlm({ script: [{ kind: "grounded" }] });
    const result = await plan(llm);

    expect(result.status).toBe("ok");
    expect(llm.calls).toHaveLength(1);
    expect(result.data.planner.trace).toMatchObject({
      promptVersion: "planner.v1",
      llmCalls: 1,
      repaired: false,
    });

    const itinerary = result.data.planner.itinerary;
    expect(itinerary.days).toHaveLength(5);
    const usedIds = itinerary.days.flatMap((day) =>
      day.items.flatMap((item) => item.entityIds),
    );
    expect(usedIds).toContain("train-3ac");
    expect(usedIds).toContain("stay-goa-fontainhas");
    expect(
      result.events.some((event) => event.type === "itinerary.ready"),
    ).toBe(true);
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
  });

  it("repairs a broken response exactly once", async () => {
    const llm = createMockLlm({
      script: [{ kind: "invalid-json" }, { kind: "grounded" }],
    });
    const result = await plan(llm);

    expect(llm.calls).toHaveLength(2);
    expect(llm.calls[1].prompt).toContain("Your previous answer was rejected");
    expect(result.status).toBe("ok");
    expect(result.data.planner.trace).toMatchObject({
      llmCalls: 2,
      repaired: true,
    });
  });

  it("rejects a second bad response with PLANNER_INVALID_OUTPUT", async () => {
    const llm = createMockLlm({
      script: [{ kind: "invalid-json" }, { kind: "invalid-schema" }],
    });
    const result = await plan(llm);

    expect(llm.calls).toHaveLength(2);
    expect(result.status).toBe("failed");
    expect(result.failure).toMatchObject({
      name: "GateFailure",
      code: "PLANNER_INVALID_OUTPUT",
    });
    expect(result.events.at(-1)).toMatchObject({
      type: "run.failed",
      reason: "GateFailure",
    });
  });

  it("stops cleanly when the token cap is exceeded", async () => {
    const llm = createMockLlm({
      script: [
        { kind: "grounded", usage: { inputTokens: 9000, outputTokens: 200 } },
      ],
    });
    const result = await plan(llm, { runBudget: { maxTokens: 500 } });

    expect(llm.calls).toHaveLength(1);
    expect(result.failure).toMatchObject({
      name: "GateFailure",
      code: "RUN_LIMIT",
    });
    expect(result.failure.message).toContain("token cap reached");
    expect(result.data.planner).toBeUndefined();
  });

  it("stops cleanly when the call cap is reached", async () => {
    const llm = createMockLlm({
      script: [{ kind: "invalid-json" }, { kind: "grounded" }],
    });
    const result = await plan(llm, { runBudget: { maxLlmCalls: 1 } });

    expect(llm.calls).toHaveLength(1);
    expect(result.failure).toMatchObject({ code: "RUN_LIMIT" });
    expect(result.failure.message).toContain("call cap reached");
  });

  it("forbids weather claims when weather is missing", async () => {
    const tools = createMockToolset();
    tools.weather = {
      ...tools.weather,
      run: async () => {
        throw new Error("weather is unavailable");
      },
    };
    const llm = createMockLlm({ script: [{ kind: "grounded" }] });
    const result = await runPlan({ input: trip, tools, llm });

    const prompt = llm.calls[0].prompt;
    expect(prompt).toContain(
      "Weather is unavailable for these dates. Do not make any weather claims.",
    );
    expect(prompt).not.toMatch(/to \d+C \|/);
    expect(result.status).toBe("ok");
    expect(result.events.at(-1)).toMatchObject({ type: "run.completed" });
  });
});

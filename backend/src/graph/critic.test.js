// Tests the verification loop: a caught hallucination, retries and the cap.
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

const stayNight = (index) => ({
  id: `s${index}`,
  title: "Stay at the approved hotel",
  entityIds: ["stay-goa-palolem"],
  estimatedCost: 0,
});

// A plan that is valid apart from one invented hotel.
const withFakeHotel = () => ({
  days: [
    {
      date: "2027-02-01",
      items: [
        {
          id: "d1-flight",
          title: "Fly to Goa",
          entityIds: ["flt-blr-goi-qp1401"],
          estimatedCost: 3650,
        },
        {
          id: "d1-fake",
          title: "Hotel Atlantis Grand",
          entityIds: ["hotel-atlantis-grand"],
          estimatedCost: 0,
        },
        {
          id: "d1-stay",
          title: "Check in to the approved stay",
          entityIds: ["stay-goa-palolem"],
          estimatedCost: 7600,
        },
      ],
    },
    { date: "2027-02-02", items: [stayNight(2)] },
    { date: "2027-02-03", items: [stayNight(3)] },
    { date: "2027-02-04", items: [stayNight(4)] },
    {
      date: "2027-02-05",
      items: [
        {
          id: "d5-return",
          title: "Return home",
          entityIds: ["flt-blr-goi-qp1401"],
          estimatedCost: 0,
        },
      ],
    },
  ],
  currency: "INR",
  estimatedTotal: 11250,
});

const plan = (llm, extra = {}) =>
  runPlan({ input: trip, tools: createMockToolset(), llm, ...extra });

describe("critic loop", () => {
  it("catches a fake hotel and fixes it on the retry", async () => {
    const llm = createMockLlm({
      script: [
        { kind: "valid", itinerary: withFakeHotel() },
        { kind: "grounded" },
      ],
    });
    const result = await plan(llm);

    const credits = result.stages.filter((stage) => stage.name === "critic");
    expect(credits).toHaveLength(2);
    expect(credits[0].status).toBe("failed");
    expect(credits[0].summary).toContain("UNKNOWN_ENTITY");
    expect(credits[1].status).toBe("ok");
    expect(llm.calls[1].prompt).toContain(
      "The critic rejected the previous plan",
    );
    expect(llm.calls[1].prompt).toContain("hotel-atlantis-grand");
    expect(result.status).toBe("ok");
    expect(result.data.final.status).toBe("complete");
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "ok",
    });
  });

  it("fails after two rejected retries and names the violations", async () => {
    const llm = createMockLlm({
      script: [
        { kind: "valid", itinerary: withFakeHotel() },
        { kind: "valid", itinerary: withFakeHotel() },
        { kind: "valid", itinerary: withFakeHotel() },
      ],
    });
    const result = await plan(llm);

    const revisions = result.stages.filter(
      (stage) => stage.name === "revise-plan",
    );
    const critiques = result.stages.filter((stage) => stage.name === "critic");
    expect(llm.calls).toHaveLength(3);
    expect(critiques).toHaveLength(3);
    expect(revisions).toHaveLength(2);
    expect(result.critiqueCount).toBe(2);
    expect(result.status).toBe("failed");
    expect(result.failure).toMatchObject({
      name: "GateFailure",
      code: "CRITIQUES_EXHAUSTED",
    });
    expect(result.failure.message).toContain("hotel-atlantis-grand");
    expect(result.events.at(-1)).toMatchObject({
      type: "run.failed",
      reason: "GateFailure",
    });
  });

  it("finalizes a clean plan as complete", async () => {
    const llm = createMockLlm({ script: [{ kind: "grounded" }] });
    const result = await plan(llm);

    expect(result.data.final).toMatchObject({ status: "complete" });
    expect(result.data.final.missing).toEqual([]);
    expect(result.data.final.assumptions.bufferPercent).toBe(0.1);
    expect(result.data.final.warnings.length).toBeGreaterThan(0);
    expect(result.data.final.itinerary.days).toHaveLength(5);
  });

  it("finalizes a degraded run as partial and names the missing parts", async () => {
    const tools = createMockToolset();
    tools.weather = {
      ...tools.weather,
      run: async () => {
        throw new Error("weather is unavailable");
      },
    };
    const llm = createMockLlm({ script: [{ kind: "grounded" }] });
    const result = await runPlan({ input: trip, tools, llm });

    expect(result.data.final.status).toBe("partial");
    expect(result.data.final.missing).toContain("weather");
    expect(result.events.at(-1)).toMatchObject({
      type: "run.completed",
      status: "partial",
    });
  });
});

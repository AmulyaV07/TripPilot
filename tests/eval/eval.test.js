// Tests the Phase 10 evaluation harness: the 24-case suite passes, the
// critic-disabled baseline leaks fabricated items, and the gate math is correct.
import { describe, expect, it } from "vitest";
import { loadCases, runAllCases, runBaseline } from "./runner.js";
import { computeStats } from "./report.js";

describe("phase 10 eval harness", () => {
  it("defines exactly 24 cases with the required category split", async () => {
    const cases = await loadCases();
    expect(cases).toHaveLength(24);
    const byCategory = {};
    for (const c of cases)
      byCategory[c.category] = (byCategory[c.category] ?? 0) + 1;
    expect(byCategory).toEqual({
      "invalid-input": 6,
      "unknown-or-infeasible-place": 4,
      "critical-agent-down": 3,
      "optional-agent-down": 3,
      "budget-too-low": 3,
      "hallucination-injected": 3,
      "happy-path": 2,
    });
  });

  it("passes every case and holds every early gate with zero downstream calls", async () => {
    const results = await runAllCases({ concurrency: 4 });
    const stats = computeStats(results, []);
    expect(stats.total).toBe(24);
    expect(stats.passRate).toBe(100);
    expect(stats.gateHeld).toBe(stats.gateTotal);
    // No early-gate case made downstream provider calls.
    for (const r of results) {
      if (
        r.expectedFailedStage === "validate-request" ||
        r.expectedFailedStage === "resolve-places"
      ) {
        expect(r.downstreamCount).toBe(0);
      }
    }
  });

  it("leaks fabricated items without the critic and none with it", async () => {
    const [withCritic, baseline] = await Promise.all([
      runAllCases({ concurrency: 4 }),
      runBaseline({ concurrency: 2 }),
    ]);
    const injected = withCritic.reduce((n, r) => n + r.injectedItems.length, 0);
    const reachedWithCritic = withCritic.reduce(
      (n, r) => n + r.reachedPlanItems.length,
      0,
    );
    const reachedWithoutCritic = baseline.reduce(
      (n, r) => n + r.reachedPlanItems.length,
      0,
    );
    expect(injected).toBeGreaterThan(0);
    // Baseline (no critic) lets every fabricated item through...
    expect(reachedWithoutCritic).toBe(injected);
    // ...and the critic catches all of them.
    expect(reachedWithCritic).toBe(0);
    const stats = computeStats(withCritic, baseline);
    expect(stats.baselineReached).toBe(injected);
    expect(stats.reachedWithCritic).toBe(0);
  });

  it("computes a pass rate that a threshold gate can fail", () => {
    const fake = [
      {
        category: "happy-path",
        passed: true,
        injectedItems: [],
        reachedPlanItems: [],
        expectedFailedStage: null,
        finalStatusMatch: true,
        failedStageMatch: true,
        downstreamCount: 0,
        duration: 1,
        llmCalls: 1,
        tokensUsed: 1,
      },
      {
        category: "happy-path",
        passed: false,
        injectedItems: [],
        reachedPlanItems: [],
        expectedFailedStage: null,
        finalStatusMatch: false,
        failedStageMatch: false,
        downstreamCount: 0,
        duration: 1,
        llmCalls: 1,
        tokensUsed: 1,
      },
    ];
    const stats = computeStats(fake, []);
    expect(stats.passRate).toBe(50);
    expect(stats.passRate < 90).toBe(true);
  });
});

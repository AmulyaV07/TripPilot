// Phase 10 evaluation report generator — writes eval/report.md and eval/report.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// eval/ lives at the repo root: <root>/eval/report.{md,json}
const EVAL_DIR = join(dirname(dirname(__dirname)), "eval");
const REPORT_MD = join(EVAL_DIR, "report.md");
const REPORT_JSON = join(EVAL_DIR, "report.json");

function pct(part, whole) {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
}

function formatDuration(ms) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function computeStats(results, baseline = []) {
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;

  const byCategory = {};
  for (const r of results) {
    const cat = (byCategory[r.category] ??= { total: 0, passed: 0 });
    cat.total++;
    if (r.passed) cat.passed++;
  }

  // Gate accuracy: cases that should stop early (failedStage at validate-request
  // or resolve-places) and did, with zero downstream provider calls.
  const gateCases = results.filter(
    (r) =>
      r.expectedFailedStage === "validate-request" ||
      r.expectedFailedStage === "resolve-places",
  );
  const gatesHeld = gateCases.filter(
    (r) => r.finalStatusMatch && r.failedStageMatch && r.downstreamCount === 0,
  );

  // Hallucination: injected vs caught by the critic (with the critic enabled).
  const halluc = results.filter((r) => r.injectedItems.length > 0);
  const injectedTotal = halluc.reduce((n, r) => n + r.injectedItems.length, 0);
  const caughtTotal = halluc.reduce((n, r) => n + r.caughtItems.length, 0);
  const reachedWithCritic = halluc.reduce(
    (n, r) => n + r.reachedPlanItems.length,
    0,
  );

  // Baseline (critic disabled): how many fabricated items reach the plan.
  const baselineReached = baseline.reduce(
    (n, r) => n + r.reachedPlanItems.length,
    0,
  );

  const avgDuration = total
    ? results.reduce((s, r) => s + r.duration, 0) / total
    : 0;
  const avgLlmCalls = total
    ? results.reduce((s, r) => s + r.llmCalls, 0) / total
    : 0;
  const avgTokens = total
    ? results.reduce((s, r) => s + r.tokensUsed, 0) / total
    : 0;

  return {
    total,
    passed,
    failed: total - passed,
    passRate: pct(passed, total),
    byCategory,
    gateTotal: gateCases.length,
    gateHeld: gatesHeld.length,
    gateAccuracy: pct(gatesHeld.length, gateCases.length),
    injectedTotal,
    caughtTotal,
    catchRate: pct(caughtTotal, injectedTotal),
    reachedWithCritic,
    baselineReached,
    avgDurationMs: Math.round(avgDuration),
    avgLlmCalls: Math.round(avgLlmCalls * 10) / 10,
    avgTokens: Math.round(avgTokens),
  };
}

function generateMarkdown(stats, results, baseline, meta) {
  const now = new Date().toISOString();
  const md = [];
  md.push("# TripPilot Phase 10 — Evaluation Report");
  md.push("");
  md.push(`**Generated:** ${now}`);
  md.push(`**Mode:** ${meta.mode}`);
  md.push(`**Threshold:** ${meta.threshold}% pass rate`);
  md.push("");
  md.push(
    "> This is a deterministic fixture evaluation of pipeline logic (gates, loops, critic). It does not measure real-world LLM quality. Quote it as a 24-case deterministic evaluation set.",
  );
  md.push("");

  md.push("## Headline numbers");
  md.push("");
  md.push("| Metric | Value |");
  md.push("|--------|-------|");
  md.push(`| Total cases | ${stats.total} |`);
  md.push(`| Passed | ${stats.passed} |`);
  md.push(`| Failed | ${stats.failed} |`);
  md.push(`| **Overall pass rate** | **${stats.passRate}%** |`);
  md.push(
    `| Gate accuracy | ${stats.gateAccuracy}% (${stats.gateHeld}/${stats.gateTotal}) |`,
  );
  md.push(`| Invented items injected | ${stats.injectedTotal} |`);
  md.push(
    `| Invented items caught by critic | ${stats.caughtTotal} (${stats.catchRate}%) |`,
  );
  md.push(
    `| Invented items reaching plan (with critic) | ${stats.reachedWithCritic} |`,
  );
  md.push(`| Average run time | ${formatDuration(stats.avgDurationMs)} |`);
  md.push(`| Average LLM calls per run | ${stats.avgLlmCalls} |`);
  md.push(`| Average tokens per run | ${stats.avgTokens} |`);
  md.push("");

  md.push("## Pass rate by category");
  md.push("");
  md.push("| Category | Passed | Total | Rate |");
  md.push("|----------|--------|-------|------|");
  for (const [cat, d] of Object.entries(stats.byCategory)) {
    md.push(
      `| ${cat} | ${d.passed} | ${d.total} | ${pct(d.passed, d.total)}% |`,
    );
  }
  md.push("");

  md.push("## Hallucination baseline (critic disabled)");
  md.push("");
  md.push(
    "The three hallucination cases re-run with the critic loop disabled, to measure what the critic prevents.",
  );
  md.push("");
  md.push(
    "| Case | Injected | Reached plan without critic | Reached plan with critic |",
  );
  md.push(
    "|------|----------|-------------------------------|--------------------------|",
  );
  const baseById = new Map(baseline.map((r) => [r.caseId, r]));
  for (const r of results.filter((x) => x.injectedItems.length > 0)) {
    const b = baseById.get(r.caseId);
    md.push(
      `| ${r.caseId} | ${r.injectedItems.join(", ")} | ${b ? b.reachedPlanItems.length : "—"} | ${r.reachedPlanItems.length} |`,
    );
  }
  md.push("");
  md.push(
    `**Before vs after:** ${stats.baselineReached} fabricated item(s) reach the plan without the critic; ${stats.reachedWithCritic} with it.`,
  );
  md.push("");

  md.push("## Case details");
  md.push("");
  md.push(
    "| Case | Category | Final status | Expected | Failed stage | Error code | Pass | Time | LLM calls |",
  );
  md.push(
    "|------|----------|--------------|----------|--------------|------------|------|------|-----------|",
  );
  for (const r of results) {
    md.push(
      `| ${r.caseId} | ${r.category} | ${r.finalStatus} | ${r.expectedFinalStatus} | ${r.failedStage ?? "—"} | ${r.errorCode ?? "—"} | ${r.passed ? "PASS" : "FAIL"} | ${formatDuration(r.duration)} | ${r.llmCalls} |`,
    );
  }
  md.push("");

  const failures = results.filter((r) => !r.passed);
  if (failures.length) {
    md.push("## Failing cases and why");
    md.push("");
    for (const r of failures) {
      const reasons = [];
      if (!r.finalStatusMatch)
        reasons.push(
          `final status ${r.finalStatus} != ${r.expectedFinalStatus}`,
        );
      if (!r.failedStageMatch)
        reasons.push(
          `failed stage ${r.failedStage} != ${r.expectedFailedStage}`,
        );
      if (!r.errorCodeMatch)
        reasons.push(`error code ${r.errorCode} != ${r.expectedErrorCode}`);
      if (
        r.injectedItems.length &&
        r.caughtItems.length < r.injectedItems.length
      )
        reasons.push(
          `critic missed ${r.injectedItems.filter((i) => !r.caughtItems.includes(i)).join(", ")}`,
        );
      if (r.error) reasons.push(`threw: ${r.error}`);
      md.push(`- **${r.caseId}** (${r.name}): ${reasons.join("; ")}`);
    }
    md.push("");
  }

  md.push("## CI gate");
  md.push("");
  if (stats.passRate >= meta.threshold) {
    md.push(
      `✅ PASS — overall pass rate ${stats.passRate}% is at or above the ${meta.threshold}% threshold.`,
    );
  } else {
    md.push(
      `❌ FAIL — overall pass rate ${stats.passRate}% is below the ${meta.threshold}% threshold.`,
    );
  }
  md.push("");
  md.push("---");
  md.push(
    "*Generated by the Phase 10 evaluation harness. Fixture mode measures pipeline logic, not live model quality.*",
  );

  return md.join("\n");
}

function generateJson(stats, results, baseline, meta) {
  return JSON.stringify(
    {
      generated: new Date().toISOString(),
      mode: meta.mode,
      threshold: meta.threshold,
      summary: stats,
      cases: results,
      baseline: baseline.map((r) => ({
        caseId: r.caseId,
        injectedItems: r.injectedItems,
        reachedPlanItems: r.reachedPlanItems,
        finalStatus: r.finalStatus,
      })),
    },
    null,
    2,
  );
}

export function writeReport(results, baseline = [], meta = {}) {
  const fullMeta = {
    mode: meta.mode ?? "fixture (deterministic)",
    threshold: meta.threshold ?? 90,
    ...meta,
  };
  const stats = computeStats(results, baseline);
  mkdirSync(EVAL_DIR, { recursive: true });
  writeFileSync(
    REPORT_MD,
    generateMarkdown(stats, results, baseline, fullMeta),
  );
  writeFileSync(REPORT_JSON, generateJson(stats, results, baseline, fullMeta));
  return { stats, reportMd: REPORT_MD, reportJson: REPORT_JSON };
}

export function printHeadline(stats) {
  const line = (label, value) => console.log(`  ${label.padEnd(32)} ${value}`);
  console.log("");
  console.log("  TripPilot Phase 10 — Evaluation");
  console.log("  " + "─".repeat(44));
  line("Total cases:", stats.total);
  line("Passed:", stats.passed);
  line("Failed:", stats.failed);
  line("Overall pass rate:", `${stats.passRate}%`);
  line(
    "Gate accuracy:",
    `${stats.gateAccuracy}% (${stats.gateHeld}/${stats.gateTotal})`,
  );
  line("Invented items injected:", stats.injectedTotal);
  line(
    "Invented caught by critic:",
    `${stats.caughtTotal} (${stats.catchRate}%)`,
  );
  line("Reached plan without critic:", stats.baselineReached);
  line("Reached plan with critic:", stats.reachedWithCritic);
  line("Avg run time:", formatDuration(stats.avgDurationMs));
  line("Avg LLM calls per run:", stats.avgLlmCalls);
  console.log("  " + "─".repeat(44));
  console.log("");
}

export { computeStats as _computeStats };

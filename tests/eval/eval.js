// Phase 10 evaluation entry point: runs the 24-case fixture suite, the
// critic-disabled baseline, and writes eval/report.{md,json}. Exits non-zero
// when the overall pass rate is below the threshold (default 90%).
import { runAllCases, runBaseline } from "./runner.js";
import { writeReport, printHeadline, computeStats } from "./report.js";

function threshold() {
  const raw = process.env.EVAL_THRESHOLD;
  const value = raw === undefined ? 90 : Number(raw);
  return Number.isFinite(value) ? value : 90;
}

async function main() {
  const passThreshold = threshold();
  const concurrency = Number(process.env.EVAL_CONCURRENCY ?? 4);

  console.log("Running Phase 10 fixture evaluation (critic enabled)...");
  const results = await runAllCases({ concurrency });

  console.log("Running critic-disabled baseline on hallucination cases...");
  const baseline = await runBaseline({ concurrency });

  const { stats } = writeReport(results, baseline, {
    mode: "fixture (deterministic)",
    threshold: passThreshold,
  });
  printHeadline(stats);

  console.log("  Report written to eval/report.md and eval/report.json");
  console.log("");

  if (stats.passRate < passThreshold) {
    console.error(
      `CI GATE FAILED: pass rate ${stats.passRate}% is below the ${passThreshold}% threshold.`,
    );
    process.exit(1);
  }

  console.log(
    `CI GATE PASSED: pass rate ${stats.passRate}% meets the ${passThreshold}% threshold.`,
  );
  process.exit(0);
}

main().catch((error) => {
  console.error("Evaluation failed:", error);
  process.exit(1);
});

export { computeStats };

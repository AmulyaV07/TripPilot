// Phase 10 live evaluation (opt-in): runs a small set of cases against the real
// LLM and live providers, reported separately from the fixture suite. Requires
// DEMO_MODE=0 and a real LLM_API_KEY; never runs in CI.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { loadConfig } from "../../backend/src/config.js";
import { createLlm } from "../../backend/src/llm/llm.js";
import { createLiveToolset } from "../../backend/src/tools/index.js";
import { runLiveCases } from "./runner.js";
import { computeStats } from "./report.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const EVAL_DIR = join(dirname(dirname(__dirname)), "eval");
const LIVE_JSON = join(EVAL_DIR, "report-live.json");
const LIVE_MD = join(EVAL_DIR, "report-live.md");

async function main() {
  const config = loadConfig();
  if (config.DEMO_MODE) {
    console.error(
      "Live eval needs DEMO_MODE=0 and a real LLM_API_KEY. Refusing to run in demo mode.",
    );
    process.exit(1);
  }
  if (!config.LLM_API_KEY) {
    console.error(
      "Live eval needs LLM_API_KEY set. Refusing to run without it.",
    );
    process.exit(1);
  }

  const llm = createLlm({
    provider: config.LLM_PROVIDER,
    model: config.LLM_MODEL,
    apiKey: config.LLM_API_KEY,
    demoMode: false,
  });
  const tools = createLiveToolset({ config });

  console.log(
    "Running Phase 10 LIVE evaluation (real LLM + live providers)...",
  );
  const results = await runLiveCases({ toolset: tools, llm, concurrency: 2 });
  const stats = computeStats(results, []);

  mkdirSync(EVAL_DIR, { recursive: true });
  writeFileSync(
    LIVE_JSON,
    JSON.stringify(
      {
        generated: new Date().toISOString(),
        mode: "live",
        summary: stats,
        cases: results,
      },
      null,
      2,
    ),
  );

  const lines = [
    "# TripPilot Phase 10 — Live Evaluation",
    "",
    `**Generated:** ${new Date().toISOString()}`,
    "**Mode:** live (real LLM + live providers)",
    "",
    "> Reported separately from the fixture suite. Live results vary run to run.",
    "",
    "| Metric | Value |",
    "|--------|-------|",
    `| Total cases | ${stats.total} |`,
    `| Passed | ${stats.passed} |`,
    `| Pass rate | ${stats.passRate}% |`,
    `| Avg run time | ${stats.avgDurationMs}ms |`,
    `| Avg LLM calls per run | ${stats.avgLlmCalls} |`,
    "",
    "## Cases",
    "",
    "| Case | Category | Final status | Expected | Pass |",
    "|------|----------|--------------|----------|------|",
    ...results.map(
      (r) =>
        `| ${r.caseId} | ${r.category} | ${r.finalStatus} | ${r.expectedFinalStatus} | ${r.passed ? "PASS" : "FAIL"} |`,
    ),
    "",
  ];
  writeFileSync(LIVE_MD, lines.join("\n"));

  console.log("");
  console.log(
    `  Live cases: ${stats.total}, passed: ${stats.passed} (${stats.passRate}%)`,
  );
  console.log(
    "  Report written to eval/report-live.md and eval/report-live.json",
  );
  process.exit(0);
}

main().catch((error) => {
  console.error("Live evaluation failed:", error);
  process.exit(1);
});

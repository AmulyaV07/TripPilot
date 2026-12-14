// Phase 10 evaluation runner — deterministic fixture runs with a concurrency
// limit, optional live mode, and a critic-disabled baseline for hallucination cases.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { UpstreamError } from "@trippilot/shared/schemas";
import { createMockToolset } from "../../backend/src/tools/index.js";
import { createMockLlm } from "../../backend/src/llm/llm.js";
import { runPlan } from "../../backend/src/graph/graph.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const CASES_FILE = join(__dirname, "cases.json");

// Provider tools that count as "downstream" work after an early gate.
const PROVIDER_TOOLS = [
  "flights",
  "stays",
  "weather",
  "attractions",
  "routing",
];

export async function loadCases() {
  const data = JSON.parse(readFileSync(CASES_FILE, "utf8"));
  return data.cases;
}

export function loadLiveCaseIds() {
  const data = JSON.parse(readFileSync(CASES_FILE, "utf8"));
  return data.liveModeCases ?? [];
}

// Overrides named tools so they throw an UpstreamError, simulating an outage.
function createBrokenToolset(mockFailures = {}) {
  const base = createMockToolset();
  const broken = { ...base };
  for (const [toolName, message] of Object.entries(mockFailures)) {
    if (!base[toolName]) continue;
    broken[toolName] = {
      ...base[toolName],
      run: async () => {
        throw new UpstreamError(message);
      },
    };
  }
  return broken;
}

function createLlmFromScript(script) {
  if (!script || script.length === 0) {
    return createMockLlm({ script: [{ kind: "grounded" }] });
  }
  return createMockLlm({ script });
}

// Pulls the actual outcome a case should be judged on from a run result.
function actualOutcome(result) {
  if (result.status === "failed") {
    const failedStage =
      [...result.stages].reverse().find((s) => s.status === "failed")?.name ??
      null;
    return {
      finalStatus: "failed",
      failedStage,
      errorCode: result.failure?.code ?? null,
    };
  }
  return {
    finalStatus: result.data?.final?.status ?? "ok",
    failedStage: null,
    errorCode: null,
  };
}

function collectEntityIds(itinerary) {
  const ids = new Set();
  for (const day of itinerary?.days ?? []) {
    for (const item of day.items ?? []) {
      for (const id of item.entityIds ?? []) ids.add(id);
    }
  }
  return ids;
}

function extractCaughtIds(repairs) {
  return repairs
    .filter((v) => v.code === "UNKNOWN_ENTITY")
    .map((v) => v.message.match(/Unknown entity "([^"]+)"/)?.[1])
    .filter(Boolean);
}

// downstreamCalls: provider tool calls made; gateCases must show zero after
// their early gate, so this drives gate accuracy.
function downstreamCalls(counts, failedStage) {
  const relevant =
    failedStage === "validate-request"
      ? ["geocode", ...PROVIDER_TOOLS]
      : PROVIDER_TOOLS;
  return relevant.reduce((sum, name) => sum + (counts[name] ?? 0), 0);
}

export async function runCase(caseDef, options = {}) {
  const { live = false, toolset, llm, skipCritic = false } = options;

  const tools =
    toolset ?? (live ? null : createBrokenToolset(caseDef.mockFailures ?? {}));
  const model = llm || (live ? null : createLlmFromScript(caseDef.llmScript));

  const start = Date.now();
  try {
    const result = await runPlan({
      input: caseDef.request,
      runId: `eval-${caseDef.id}-${Date.now()}`,
      tools,
      llm: model,
      clock: () => Date.now(),
      skipCritic,
    });
    const duration = Date.now() - start;
    const actual = actualOutcome(result);
    const expected = caseDef.expected;

    const finalStatusMatch = actual.finalStatus === expected.finalStatus;
    const failedStageMatch = expected.failedStage
      ? actual.failedStage === expected.failedStage
      : true;
    const errorCodeMatch = expected.errorCode
      ? actual.errorCode === expected.errorCode
      : true;

    // Hallucination cases: were the injected items caught by the critic AND
    // absent from the final plan?
    const injected = caseDef.injectedItems ?? [];
    const caughtIds = extractCaughtIds(result.data?.repairs ?? []);
    const finalIds = collectEntityIds(result.data?.final?.itinerary);
    const reachedPlan = injected.filter((id) => finalIds.has(id));
    const allCaught = injected.every((id) => caughtIds.includes(id));
    const noneReached =
      !skipCritic && injected.every((id) => !finalIds.has(id));
    const hallucinationOk = injected.length === 0 || (allCaught && noneReached);

    const passed =
      finalStatusMatch && failedStageMatch && errorCodeMatch && hallucinationOk;

    const counts = result.counts ?? {};
    return {
      caseId: caseDef.id,
      category: caseDef.category,
      name: caseDef.name,
      passed,
      skipCritic,
      finalStatus: actual.finalStatus,
      expectedFinalStatus: expected.finalStatus,
      finalStatusMatch,
      failedStage: actual.failedStage,
      expectedFailedStage: expected.failedStage ?? null,
      failedStageMatch,
      errorCode: actual.errorCode,
      expectedErrorCode: expected.errorCode ?? null,
      errorCodeMatch,
      downstreamCount: downstreamCalls(counts, actual.failedStage),
      injectedItems: injected,
      caughtItems: injected.filter((id) => caughtIds.includes(id)),
      reachedPlanItems: reachedPlan,
      duration,
      tokensUsed: result.runBudget?.tokensUsed ?? 0,
      llmCalls: result.runBudget?.llmCalls ?? 0,
      toolCounts: counts,
      stages: result.stages.map((s) => ({
        name: s.name,
        status: s.status,
        durationMs: s.durationMs,
      })),
      error: null,
    };
  } catch (error) {
    const duration = Date.now() - start;
    return {
      caseId: caseDef.id,
      category: caseDef.category,
      name: caseDef.name,
      passed: false,
      skipCritic,
      finalStatus: "error",
      expectedFinalStatus: caseDef.expected.finalStatus,
      finalStatusMatch: false,
      failedStage: null,
      expectedFailedStage: caseDef.expected.failedStage ?? null,
      failedStageMatch: false,
      errorCode: null,
      expectedErrorCode: caseDef.expected.errorCode ?? null,
      errorCodeMatch: false,
      downstreamCount: 0,
      injectedItems: caseDef.injectedItems ?? [],
      caughtItems: [],
      reachedPlanItems: [],
      duration,
      tokensUsed: 0,
      llmCalls: 0,
      toolCounts: {},
      stages: [],
      error: error.message,
    };
  }
}

// Runs cases with a fixed concurrency ceiling so live mode stays polite.
async function runPool(cases, limit, worker) {
  const results = new Array(cases.length);
  let cursor = 0;
  async function next() {
    while (cursor < cases.length) {
      const index = cursor++;
      results[index] = await worker(cases[index], index);
    }
  }
  const runners = Array.from({ length: Math.min(limit, cases.length) }, next);
  await Promise.all(runners);
  return results;
}

export async function runAllCases(options = {}) {
  const { concurrency = 4, caseFilter, ...rest } = options;
  const all = await loadCases();
  const cases = caseFilter ? all.filter((c) => caseFilter(c)) : all;
  return runPool(cases, concurrency, (caseDef) => runCase(caseDef, rest));
}

// The baseline: hallucination cases re-run with the critic disabled, to measure
// how many fabricated items would reach the plan without the critic loop.
export async function runBaseline(options = {}) {
  const { concurrency = 4, ...rest } = options;
  const cases = (await loadCases()).filter(
    (c) => c.category === "hallucination-injected",
  );
  return runPool(cases, concurrency, (caseDef) =>
    runCase(caseDef, { ...rest, skipCritic: true }),
  );
}

export async function runLiveCases(options = {}) {
  const { concurrency = 2, ...rest } = options;
  const ids = loadLiveCaseIds();
  const cases = (await loadCases()).filter((c) => ids.includes(c.id));
  return runPool(cases, concurrency, (caseDef) =>
    runCase(caseDef, { ...rest, live: true }),
  );
}

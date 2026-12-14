// Trip run routes: create, read, stream and resume.
import { randomUUID } from "node:crypto";
import { tripRequestSchema } from "@trippilot/shared/schemas";
import { ledgerFor, resumeSeed } from "../../graph/resume.js";
import { runPlanningStream } from "../../graph/runner.js";
import { requireTripAccess } from "../access.js";
import { scenarioSetup } from "../scenarios.js";
import { formatSse, stageEventsFromRecords } from "../sse.js";

const invalidRequest = (issues) => ({
  code: "INVALID_REQUEST",
  userMessage: "The trip request is invalid. Check the fields and try again.",
  issues: issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  })),
});

export function registerTripRoutes(
  app,
  { repository, bus, tools, llm, clock, demoMode = false, runBudget = {} },
) {
  const finish = async ({ runId, outcome, stageCount }) => {
    const failure = outcome.state?.failure ?? null;
    const status = outcome.status;
    const result = failure
      ? null
      : {
          status,
          stages: stageCount,
          final: outcome.state?.data?.final ?? null,
          budget: outcome.state?.data?.budget?.breakdown ?? null,
          warnings: outcome.state?.data?.critic?.warnings ?? [],
          counts: outcome.counts,
        };
    await repository.updateRun(runId, {
      status,
      finishedAt: new Date(clock()).toISOString(),
      totalTokens: outcome.state?.runBudget?.tokensUsed ?? 0,
      result,
      failure,
    });
    bus.publish(runId, { type: "done", runId, status, result, failure });
  };

  const execute = async ({
    runId,
    input,
    ledger,
    seed = {},
    startSeq = 0,
    runTools = tools,
    runLlm = llm,
  }) => {
    bus.begin(runId);
    let written = 0;
    const publish = (event) => bus.publish(runId, event);
    let outcome;
    try {
      outcome = await runPlanningStream({
        input,
        runId,
        tools: runTools,
        llm: runLlm,
        seed,
        ledger,
        clock,
        runBudget,
        onEvent: publish,
        onStage: async (stage, state) => {
          await repository.addStageRecord({
            runId,
            seq: startSeq + stage.seq,
            stage: stage.name,
            status: stage.status,
            durationMs: stage.durationMs,
            input: { request: state?.data?.request ?? input },
            output: {
              summary: stage.summary,
              data: state?.data ?? {},
              replanCount: state?.replanCount ?? 0,
              critiqueCount: state?.critiqueCount ?? 0,
              runBudget: state?.runBudget ?? null,
            },
            errors:
              stage.status === "failed" && state?.failure
                ? [state.failure]
                : [],
          });
          written += 1;
        },
      });
    } catch (error) {
      const failure = {
        name: "UpstreamError",
        code: "UPSTREAM_FAILURE",
        message: "The run failed unexpectedly.",
      };
      await repository.updateRun(runId, {
        status: "failed",
        finishedAt: new Date(clock()).toISOString(),
        failure,
      });
      bus.publish(runId, { type: "done", runId, status: "failed", failure });
      return { runId, error };
    }
    await finish({ runId, outcome, stageCount: written });
    return { runId };
  };

  app.post("/api/trips", async (request, reply) => {
    const parsed = tripRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(invalidRequest(parsed.error.issues));
    }
    if (llm?.provider === "ollama" && parsed.data.currency !== "INR") {
      return reply.code(400).send(
        invalidRequest([
          {
            path: ["currency"],
            message: "Local fare and lodging estimates use INR",
          },
        ]),
      );
    }
    const setup = scenarioSetup({
      scenario: request.headers["x-trippilot-scenario"],
      demoMode,
      input: parsed.data,
      tools,
    });
    const runId = `run-${randomUUID()}`;
    await repository.createRun({
      id: runId,
      ownerId: request.ownerId,
      request: setup.input,
      status: "running",
      createdAt: new Date(clock()).toISOString(),
    });
    void execute({
      runId,
      input: setup.input,
      runTools: setup.tools,
      runLlm: setup.llm ?? llm,
    });
    return reply.code(202).send({ runId, scenario: setup.scenario });
  });

  const access = (request, options) =>
    requireTripAccess(
      repository,
      request.params.runId,
      request.ownerId,
      options,
    );

  app.get("/api/trips", async (request) => {
    const invited = new Set(await repository.acceptedTripIds(request.ownerId));
    const runs = (await repository.listRuns()).filter(
      (run) =>
        run.ownerId && (run.ownerId === request.ownerId || invited.has(run.id)),
    );
    return {
      runs: runs.map((run) => ({
        runId: run.id,
        status: run.status,
        createdAt: run.createdAt,
        finishedAt: run.finishedAt ?? null,
        request: run.request,
        result: run.result ?? null,
        failure: run.failure ?? null,
      })),
    };
  });

  // The persisted stage records, so the UI can show what every agent produced.
  app.get("/api/trips/:runId/stages", async (request) => {
    const { run } = await access(request);
    const records = await repository.listStageRecords(run.id);
    const workspace = request.query?.view === "workspace";
    // The workspace needs the current research snapshot and earlier timings.
    const latest = workspace
      ? records.findLastIndex((record) => record.output?.data != null)
      : -1;
    return {
      runId: run.id,
      stages: records.map((record, index) => ({
        seq: record.seq,
        stage: record.stage,
        status: record.status,
        durationMs: record.durationMs,
        summary: record.output?.summary ?? null,
        data:
          !workspace || index === latest ? (record.output?.data ?? null) : null,
        errors: workspace ? [] : (record.errors ?? []),
      })),
    };
  });

  app.get("/api/trips/:runId", async (request) => {
    const { run } = await access(request);
    return {
      runId: run.id,
      status: run.status,
      createdAt: run.createdAt,
      finishedAt: run.finishedAt ?? null,
      totalTokens: run.totalTokens ?? 0,
      request: run.request,
      result: run.result ?? null,
      failure: run.failure ?? null,
    };
  });

  app.get("/api/trips/:runId/events", async (request, reply) => {
    const { run } = await access(request);
    reply.hijack();
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      unsubscribe?.();
      reply.raw.end();
    };
    const send = (event) => {
      if (closed) return;
      reply.raw.write(formatSse(event));
    };

    let unsubscribe = null;
    const replay = bus.replay(run.id);
    if (replay) {
      unsubscribe = bus.subscribe(run.id, (event) => {
        send(event);
        if (event.type === "done") close();
      });
      reply.raw.on("close", close);
      for (const event of replay) send(event);
    } else {
      // The run may have finished while ownership was being checked.
      const latest =
        run.status === "running" ? await repository.getRun(run.id) : run;
      const records = await repository.listStageRecords(run.id);
      for (const event of stageEventsFromRecords(records)) send(event);
      send({
        type: "done",
        runId: run.id,
        status: latest.status,
        result: latest.result ?? null,
        failure: latest.failure ?? null,
      });
      close();
    }
    return reply;
  });

  app.post("/api/trips/:runId/resume", async (request, reply) => {
    const { run } = await access(request, { write: true });
    if (run.status === "running") {
      return reply.code(409).send({
        code: "RUN_IN_PROGRESS",
        userMessage: "That run is still in progress.",
      });
    }
    const records = await repository.listStageRecords(run.id);
    const seed = resumeSeed(records);
    const ledger = ledgerFor(records);
    const startSeq = records.reduce(
      (highest, record) => Math.max(highest, record.seq + 1),
      0,
    );

    await repository.updateRun(run.id, {
      status: "running",
      finishedAt: null,
      failure: null,
      result: null,
    });
    void execute({
      runId: run.id,
      input: run.request,
      ledger,
      seed,
      startSeq,
    });

    return reply.code(202).send({
      runId: run.id,
      resumed: true,
      skippedStages: Object.entries(ledger.remaining)
        .filter(([, count]) => count > 0)
        .map(([stage]) => stage),
    });
  });
}

// Repeatable watch schedules: BullMQ on Redis, a local timer everywhere else.
const QUEUE_NAME = "trippilot-watch";
const JOB_NAME = "watch-tick";
const JOB_ID = "watch-tick-repeat";

export function repeatJobOptions(everyMs) {
  return {
    jobId: JOB_ID,
    repeat: { every: everyMs },
    removeOnComplete: 50,
    removeOnFail: 50,
  };
}

export function createInlineScheduler({ tick, everyMs, logger }) {
  let timer = null;
  let running = null;
  return {
    kind: "inline",
    everyMs,
    async start() {
      if (timer) return;
      timer = setInterval(() => {
        if (running) return;
        running = Promise.resolve()
          .then(tick)
          .catch((error) => logger?.warn?.({ err: error }, "watch tick failed"))
          .finally(() => {
            running = null;
          });
      }, everyMs);
      timer.unref?.();
    },
    async stop() {
      if (timer) clearInterval(timer);
      timer = null;
      await running;
    },
  };
}

export function createBullScheduler({ tick, everyMs, redisUrl, logger }) {
  let queue = null;
  let worker = null;
  const url = new URL(redisUrl);
  const connection = {
    host: url.hostname,
    port: Number(url.port || 6379),
    // Fail fast when Redis is configured but not running, instead of hanging.
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 3_000,
    retryStrategy: () => null,
    ...(url.username ? { username: url.username } : {}),
    ...(url.password ? { password: url.password } : {}),
    ...(url.pathname.length > 1 ? { db: Number(url.pathname.slice(1)) } : {}),
  };

  return {
    kind: "bullmq",
    everyMs,
    async start() {
      const { Queue, Worker } = await import("bullmq");
      queue = new Queue(QUEUE_NAME, { connection });
      // Without a listener, a dropped Redis connection is an unhandled error
      // event and takes the whole API process down with it.
      queue.on("error", (error) =>
        logger?.warn?.({ err: error }, "watch queue connection error"),
      );
      await queue.add(JOB_NAME, {}, repeatJobOptions(everyMs));
      worker = new Worker(QUEUE_NAME, () => tick(), { connection });
      worker.on("error", (error) =>
        logger?.warn?.({ err: error }, "watch worker connection error"),
      );
      worker.on("failed", (job, error) =>
        logger?.warn?.({ jobId: job?.id, err: error }, "watch tick failed"),
      );
      logger?.info?.({ everyMs }, "watch scheduler started on Redis");
    },
    async stop() {
      await worker?.close().catch(() => {});
      await queue?.close().catch(() => {});
      worker = null;
      queue = null;
    },
  };
}

const timeoutAfter = (ms, message) =>
  new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    timer.unref?.();
  });

// Resolve after `ms` whatever the promise does: shutdown must not hang either.
const settle = (promise, ms) =>
  Promise.race([
    promise.catch(() => {}),
    timeoutAfter(ms, "timeout").catch(() => {}),
  ]);

// Redis is optional: a configured-but-unreachable server falls back to the timer.
export function createWatchScheduler({
  config,
  tick,
  logger,
  createBull = createBullScheduler,
  startTimeoutMs = 5_000,
}) {
  const everyMs = config.WATCH_TICK_MS ?? 60_000;
  if (!config.REDIS_URL)
    return createInlineScheduler({ tick, everyMs, logger });

  const bull = createBull({
    tick,
    everyMs,
    redisUrl: config.REDIS_URL,
    logger,
  });
  const inline = createInlineScheduler({ tick, everyMs, logger });
  const scheduler = {
    kind: "bullmq",
    everyMs,
    async start() {
      try {
        // A Redis client can hang instead of rejecting, so bound the attempt.
        await Promise.race([
          bull.start(),
          timeoutAfter(
            startTimeoutMs,
            `Redis did not answer within ${startTimeoutMs} ms`,
          ),
        ]);
      } catch (error) {
        logger?.warn?.(
          { err: error },
          "Redis is not reachable; using the in-process watch timer",
        );
        await settle(bull.stop(), 1_000);
        await inline.start();
        scheduler.kind = "inline";
      }
    },
    async stop() {
      await settle(bull.stop(), 1_000);
      await inline.stop();
    },
  };
  return scheduler;
}

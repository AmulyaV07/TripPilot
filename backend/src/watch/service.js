// Watch creation, server capabilities and scheduled execution.
import { LibraryError } from "../api/library-memory.js";
import { createDailyCallBudget } from "./budget.js";
import { createWatchRunner } from "./runner.js";

const defaultLabel = ({ target }) =>
  target.placeName ? `Rain alert · ${target.placeName}` : "Rain alert";

export function createWatchService({
  repository,
  tools,
  clock = () => Date.now(),
  config = {},
  logger,
}) {
  const maxActive = config.WATCH_MAX_ACTIVE ?? 5;
  const rainThresholdMm = config.WATCH_RAIN_MM_THRESHOLD ?? 2;
  const weatherAvailable =
    !config.DEMO_MODE &&
    config.LIVE_TRAVEL_DATA !== false &&
    typeof tools.weather?.forecast === "function";
  const budget = createDailyCallBudget({
    cap: config.WATCH_DAILY_CALL_CAP ?? 500,
    clock,
  });
  const runner = createWatchRunner({
    repository,
    tools,
    clock,
    budget,
    rainThresholdMm,
    logger,
    weatherAvailable,
  });

  const assertCapacity = async (ownerId) => {
    const active = await repository.countActiveWatches(ownerId);
    if (active >= maxActive) {
      throw new LibraryError(
        "WATCH_LIMIT",
        409,
        `You can keep ${maxActive} watches running at once. Pause or delete one to add another.`,
      );
    }
  };

  function assertAvailable(kind) {
    if (kind !== "weather-alert") {
      throw new LibraryError(
        "WATCH_UNSUPPORTED",
        422,
        "Live monitoring is unavailable for this watch type.",
      );
    }
    if (!weatherAvailable) {
      throw new LibraryError(
        "WATCH_PROVIDER_DISABLED",
        503,
        "Live weather watches are disabled on this server.",
      );
    }
  }

  return {
    assertAvailable,
    capabilities: {
      weatherAvailable,
      schedulerEnabled: config.WATCH_SCHEDULER !== false,
      tickMs: config.WATCH_TICK_MS ?? 60_000,
      rainThresholdMm,
      persistent: repository.kind === "prisma",
    },
    tick: () => runner.tick(),

    async createWatch(ownerId, input) {
      assertAvailable(input.kind);
      await assertCapacity(ownerId);
      const label = input.label?.trim() || defaultLabel(input);
      return repository.createWatch(ownerId, { ...input, label });
    },

    async setStatus(ownerId, id, status) {
      if (status === "active") {
        const watch = await repository.getWatch(ownerId, id);
        assertAvailable(watch.kind);
        if (watch.status === "expired") {
          throw new LibraryError(
            "WATCH_EXPIRED",
            409,
            "The watched dates have passed. Create a watch with new dates.",
          );
        }
        if (watch.status !== "active") await assertCapacity(ownerId);
      }
      return repository.setWatchStatus(ownerId, id, status);
    },
  };
}

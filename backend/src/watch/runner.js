import { randomUUID } from "node:crypto";
import { run as checkWeather } from "./checks/weather-alert.js";
import { nextCheckAt } from "./schedule.js";

export function createWatchRunner({
  repository,
  tools,
  clock = Date.now,
  budget,
  rainThresholdMm = 2,
  weatherAvailable,
  logger,
}) {
  return {
    async tick() {
      const summary = { checked: 0, created: 0, capped: 0, skipped: 0 };
      if (!weatherAvailable) return summary;

      for (const watch of await repository.listActiveWatches()) {
        const now = clock();
        const due = nextCheckAt(watch);
        if (!due || Date.parse(due) > now) continue;
        if (budget && !budget.consume(1)) {
          summary.capped += 1;
          break;
        }
        const claim = new Date(now).toISOString();
        if (!(await repository.claimWatch(watch, claim))) {
          summary.skipped += 1;
          continue;
        }

        let result;
        try {
          result = await checkWeather({
            watch,
            tools,
            clock,
            options: { rainThresholdMm },
          });
        } catch (error) {
          logger?.warn?.(
            { watchId: watch.id, err: error },
            "watch forecast failed",
          );
          result = {
            outcome: "error",
            message:
              "Open-Meteo forecast unavailable or invalid. A retry is scheduled.",
          };
        }
        const { updates = [], ...details } = result;
        const checkedAt = new Date(clock()).toISOString();
        const saved = await repository.completeWatchCheck(
          watch.id,
          claim,
          {
            id: `check-${randomUUID()}`,
            checkedAt,
            ...details,
          },
          updates.map((update) => ({
            ...update,
            id: `update-${randomUUID()}`,
            ownerId: watch.ownerId,
            watchId: watch.id,
            kind: watch.kind,
            tripId: watch.tripId ?? null,
            createdAt: checkedAt,
            read: false,
          })),
        );
        if (saved === null) {
          summary.skipped += 1;
          continue;
        }
        summary.checked += 1;
        summary.created += saved;
      }

      return summary;
    },
  };
}

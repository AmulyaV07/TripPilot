import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, it } from "vitest";
import { liveAlertPrefix } from "./schedule.js";
import { createPrismaWatchStore } from "./store-prisma.js";

const databaseUrl = process.env.WATCH_TEST_DATABASE_URL;

it.skipIf(!databaseUrl)(
  "persists scan and unread state across PostgreSQL clients and rejects legacy alerts",
  async () => {
    const options = { datasourceUrl: databaseUrl };
    const firstClient = new PrismaClient(options);
    const secondClient = new PrismaClient(options);
    const first = createPrismaWatchStore(firstClient);
    const second = createPrismaWatchStore(secondClient);
    const ownerId = `watch-test-${randomUUID()}`;
    try {
      const watch = await first.createWatch(ownerId, {
        kind: "weather-alert",
        label: "Jaipur test watch",
        schedule: "daily",
        target: {
          type: "weather-alert",
          lat: 26.9,
          lng: 75.8,
          startDate: "2026-12-14",
          endDate: "2026-12-14",
        },
      });
      const [due] = (await first.listActiveWatches()).filter(
        (record) => record.id === watch.id,
      );
      const stamp = new Date().toISOString();
      const claims = await Promise.all([
        first.claimWatch(due, stamp),
        second.claimWatch(due, stamp),
      ]);
      expect(claims.filter(Boolean)).toHaveLength(1);
      const alert = {
        id: randomUUID(),
        watchId: watch.id,
        ownerId,
        kind: "weather-alert",
        title: "Test rain alert",
        body: "Test forecast",
        dedupeKey: `${liveAlertPrefix}${watch.id}:2026-12-14`,
      };
      await firstClient.update.create({
        data: {
          ...alert,
          id: randomUUID(),
          dedupeKey: `weather:${watch.id}:old-fixture`,
        },
      });
      const check = {
        id: randomUUID(),
        checkedAt: stamp,
        outcome: "rain",
        message: "Test forecast",
      };
      expect(
        await first.completeWatchCheck(watch.id, stamp, check, [alert]),
      ).toBe(1);
      await firstClient.$disconnect();
      expect(await second.getWatch(ownerId, watch.id)).toMatchObject({
        lastCheckedAt: stamp,
      });
      expect(await second.listWatchChecks(ownerId, watch.id)).toEqual([check]);
      expect(await second.unreadCount(ownerId)).toBe(1);
      expect(
        (await second.listWatchUpdates(ownerId, watch.id)).map(({ id }) => id),
      ).toEqual([alert.id]);
      await second.markUpdateRead(ownerId, alert.id);
      expect(await second.unreadCount(ownerId)).toBe(0);
      await second.deleteWatch(ownerId, watch.id);
      expect(
        await secondClient.watchCheck.count({ where: { watchId: watch.id } }),
      ).toBe(0);
      expect(
        await secondClient.update.count({ where: { watchId: watch.id } }),
      ).toBe(0);
    } finally {
      await second.deleteWatchesForOwner(ownerId);
      await Promise.all([
        firstClient.$disconnect(),
        secondClient.$disconnect(),
      ]);
    }
  },
);

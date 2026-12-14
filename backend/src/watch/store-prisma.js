// Prisma-backed watch store; mirrors the in-memory contract.
import { randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";
import {
  checkLeaseMs,
  displayStatus,
  historyLimit,
  liveAlertPrefix,
  nextCheckAt,
} from "./schedule.js";

const liveAlert = { dedupeKey: { startsWith: liveAlertPrefix } };

const iso = (value) => (value ? new Date(value).toISOString() : null);

const toWatch = (row) => ({
  id: row.id,
  kind: row.kind,
  label: row.label,
  tripId: row.tripId ?? undefined,
  schedule: row.schedule,
  intervalMinutes: row.intervalMinutes ?? null,
  status: displayStatus(row),
  active: displayStatus(row) === "active",
  target: row.target,
  baseline: row.baseline ?? null,
  lastCheckedAt: iso(row.lastCheckedAt),
  nextCheckAt: nextCheckAt(row),
  lastError: row.lastError ?? null,
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

const toUpdate = (row) => ({
  id: row.id,
  watchId: row.watchId,
  kind: row.kind,
  tripId: row.tripId ?? undefined,
  title: row.title,
  body: row.body,
  data: row.data ?? undefined,
  createdAt: iso(row.createdAt),
  read: row.read,
});

export function createPrismaWatchStore(prisma) {
  const owned = async (ownerId, id) => {
    const row = await prisma.watch.findUnique({ where: { id } });
    if (!row || row.ownerId !== ownerId) throw notFound();
    return row;
  };

  return {
    async listWatches(ownerId) {
      const rows = await prisma.watch.findMany({
        where: { ownerId },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(toWatch);
    },

    async listActiveWatches() {
      const rows = await prisma.watch.findMany({
        where: { status: "active", kind: "weather-alert" },
      });
      return rows.map((row) => ({
        ...row,
        lastCheckedAt: iso(row.lastCheckedAt),
        createdAt: iso(row.createdAt),
        updatedAt: iso(row.updatedAt),
      }));
    },

    async getWatch(ownerId, id) {
      return toWatch(await owned(ownerId, id));
    },

    async countActiveWatches(ownerId) {
      return prisma.watch.count({
        where: { ownerId, status: "active", kind: "weather-alert" },
      });
    },

    async createWatch(ownerId, input) {
      const row = await prisma.watch.create({
        data: {
          id: `watch-${randomUUID()}`,
          ownerId,
          kind: input.kind,
          label: input.label,
          tripId: input.tripId ?? null,
          schedule: input.schedule,
          intervalMinutes: input.intervalMinutes ?? null,
          status: "active",
          target: input.target,
        },
      });
      return toWatch(row);
    },

    async setWatchStatus(ownerId, id, status) {
      const watch = await owned(ownerId, id);
      if (watch.status === "expired" || watch.status === status)
        return toWatch(watch);
      await prisma.watch.updateMany({
        where: { id, ownerId, status: watch.status },
        data: { status, checkClaimedAt: null },
      });
      return toWatch(await owned(ownerId, id));
    },

    async deleteWatch(ownerId, id) {
      await owned(ownerId, id);
      await prisma.watch.delete({ where: { id } });
      return true;
    },

    async claimWatch(snapshot, claim) {
      const result = await prisma.watch.updateMany({
        where: {
          id: snapshot.id,
          status: "active",
          lastCheckedAt: snapshot.lastCheckedAt,
          updatedAt: snapshot.updatedAt,
          OR: [
            { checkClaimedAt: null },
            {
              checkClaimedAt: {
                lte: new Date(Date.parse(claim) - checkLeaseMs),
              },
            },
          ],
        },
        data: { checkClaimedAt: claim },
      });
      return result.count === 1;
    },

    async completeWatchCheck(id, claim, check, alerts) {
      return prisma.$transaction(async (tx) => {
        const watch = await tx.watch.updateMany({
          where: { id, checkClaimedAt: claim, status: "active" },
          data: {
            checkClaimedAt: null,
            lastCheckedAt: check.checkedAt,
            lastError: check.outcome === "error" ? check.message : null,
            ...(check.outcome === "expired" ? { status: "expired" } : {}),
          },
        });
        if (!watch.count) return null;
        const { id: checkId, checkedAt, ...details } = check;
        await tx.watchCheck.create({
          data: { id: checkId, watchId: id, checkedAt, details },
        });
        const older = await tx.watchCheck.findMany({
          where: { watchId: id },
          orderBy: [{ checkedAt: "desc" }, { id: "desc" }],
          skip: historyLimit,
          select: { id: true },
        });
        if (older.length) {
          await tx.watchCheck.deleteMany({
            where: { id: { in: older.map((row) => row.id) } },
          });
        }
        if (!alerts.length) return 0;
        const result = await tx.update.createMany({
          data: alerts,
          skipDuplicates: true,
        });
        return result.count;
      });
    },

    async listWatchChecks(ownerId, id) {
      await owned(ownerId, id);
      const rows = await prisma.watchCheck.findMany({
        where: { watchId: id },
        orderBy: [{ checkedAt: "desc" }, { id: "desc" }],
        take: historyLimit,
      });
      return rows.map((row) => ({
        ...row.details,
        id: row.id,
        checkedAt: iso(row.checkedAt),
      }));
    },

    async listUpdates(ownerId, { unreadOnly = false } = {}) {
      const rows = await prisma.update.findMany({
        where: {
          ownerId,
          ...liveAlert,
          ...(unreadOnly ? { read: false } : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });
      return rows.map(toUpdate);
    },

    async listWatchUpdates(ownerId, watchId) {
      await owned(ownerId, watchId);
      const rows = await prisma.update.findMany({
        where: { ownerId, watchId, ...liveAlert },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });
      return rows.map(toUpdate);
    },

    async unreadCount(ownerId) {
      return prisma.update.count({
        where: { ownerId, read: false, ...liveAlert },
      });
    },

    async markUpdateRead(ownerId, id) {
      const row = await prisma.update.findFirst({
        where: { id, ...liveAlert },
      });
      if (!row || row.ownerId !== ownerId) throw notFound();
      return toUpdate(
        await prisma.update.update({ where: { id }, data: { read: true } }),
      );
    },

    async markAllUpdatesRead(ownerId) {
      await prisma.update.updateMany({
        where: { ownerId, read: false, ...liveAlert },
        data: { read: true },
      });
      return true;
    },

    async deleteWatchesForOwner(ownerId) {
      await prisma.watch.deleteMany({ where: { ownerId } });
      return true;
    },
  };
}

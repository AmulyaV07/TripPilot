// In-memory watch agents and their updates, mirroring the Prisma store.
import { randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";
import {
  checkLeaseMs,
  displayStatus,
  historyLimit,
  liveAlertPrefix,
  nextCheckAt,
} from "./schedule.js";

const isLive = (update) => update.dedupeKey.startsWith(liveAlertPrefix);

const clone = (value) => structuredClone(value);

const toWatch = (watch) => ({
  id: watch.id,
  kind: watch.kind,
  label: watch.label,
  tripId: watch.tripId ?? undefined,
  schedule: watch.schedule,
  intervalMinutes: watch.intervalMinutes ?? null,
  status: displayStatus(watch),
  active: displayStatus(watch) === "active",
  target: clone(watch.target),
  baseline: watch.baseline ? clone(watch.baseline) : null,
  lastCheckedAt: watch.lastCheckedAt ?? null,
  nextCheckAt: nextCheckAt(watch),
  lastError: watch.lastError ?? null,
  createdAt: watch.createdAt,
  updatedAt: watch.updatedAt,
});

const toUpdate = (update) => ({
  id: update.id,
  watchId: update.watchId,
  kind: update.kind,
  tripId: update.tripId ?? undefined,
  title: update.title,
  body: update.body,
  data: update.data ? clone(update.data) : undefined,
  createdAt: update.createdAt,
  read: update.read,
});

const newestFirst = (left, right) =>
  right.createdAt.localeCompare(left.createdAt) ||
  right.id.localeCompare(left.id);

export function createMemoryWatchStore({ clock = () => Date.now() } = {}) {
  const watches = new Map();
  const updates = new Map();
  const checks = new Map();
  const seenKeys = new Set();
  const now = () => new Date(clock()).toISOString();

  const ownedWatch = (ownerId, id) => {
    const watch = watches.get(id);
    if (!watch || watch.ownerId !== ownerId) throw notFound();
    return watch;
  };
  const ownedUpdate = (ownerId, id) => {
    const update = updates.get(id);
    if (!update || update.ownerId !== ownerId || !isLive(update))
      throw notFound();
    return update;
  };

  return {
    async listWatches(ownerId) {
      return [...watches.values()]
        .filter((watch) => watch.ownerId === ownerId)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map((watch) => toWatch(clone(watch)));
    },

    async listActiveWatches() {
      return [...watches.values()]
        .filter(
          (watch) =>
            watch.status === "active" && watch.kind === "weather-alert",
        )
        .map(clone);
    },

    async getWatch(ownerId, id) {
      return toWatch(clone(ownedWatch(ownerId, id)));
    },

    async countActiveWatches(ownerId) {
      return [...watches.values()].filter(
        (watch) =>
          watch.ownerId === ownerId &&
          watch.status === "active" &&
          watch.kind === "weather-alert",
      ).length;
    },

    async createWatch(ownerId, input) {
      const stamp = now();
      const watch = {
        id: `watch-${randomUUID()}`,
        ownerId,
        kind: input.kind,
        label: input.label,
        tripId: input.tripId,
        schedule: input.schedule,
        intervalMinutes: input.intervalMinutes ?? null,
        status: "active",
        target: clone(input.target),
        checkClaimedAt: null,
        lastCheckedAt: null,
        lastError: null,
        createdAt: stamp,
        updatedAt: stamp,
      };
      watches.set(watch.id, watch);
      return toWatch(clone(watch));
    },

    async setWatchStatus(ownerId, id, status) {
      const watch = ownedWatch(ownerId, id);
      if (watch.status === "expired" || watch.status === status)
        return toWatch(watch);
      watch.status = status;
      watch.checkClaimedAt = null;
      watch.updatedAt = now();
      return toWatch(clone(watch));
    },

    async deleteWatch(ownerId, id) {
      ownedWatch(ownerId, id);
      watches.delete(id);
      checks.delete(id);
      for (const [updateId, update] of updates) {
        if (update.watchId === id) {
          updates.delete(updateId);
          seenKeys.delete(update.dedupeKey);
        }
      }
      return true;
    },

    async claimWatch(snapshot, claim) {
      const watch = watches.get(snapshot.id);
      if (
        watch?.status !== "active" ||
        watch.lastCheckedAt !== snapshot.lastCheckedAt ||
        watch.updatedAt !== snapshot.updatedAt ||
        Date.parse(watch.checkClaimedAt) > Date.parse(claim) - checkLeaseMs
      )
        return false;
      watch.checkClaimedAt = claim;
      return true;
    },

    async completeWatchCheck(id, claim, check, alerts) {
      const watch = watches.get(id);
      if (watch?.status !== "active" || watch.checkClaimedAt !== claim)
        return null;
      watch.checkClaimedAt = null;
      watch.lastCheckedAt = check.checkedAt;
      watch.lastError = check.outcome === "error" ? check.message : null;
      watch.updatedAt = now();
      if (check.outcome === "expired") watch.status = "expired";
      checks.set(
        id,
        [clone(check), ...(checks.get(id) ?? [])].slice(0, historyLimit),
      );
      let created = 0;
      for (const update of alerts) {
        if (seenKeys.has(update.dedupeKey)) continue;
        seenKeys.add(update.dedupeKey);
        updates.set(update.id, clone(update));
        created += 1;
      }
      return created;
    },

    async listWatchChecks(ownerId, id) {
      ownedWatch(ownerId, id);
      return clone(checks.get(id) ?? []);
    },

    async listUpdates(ownerId, { unreadOnly = false } = {}) {
      return [...updates.values()]
        .filter(
          (update) =>
            update.ownerId === ownerId &&
            isLive(update) &&
            (!unreadOnly || !update.read),
        )
        .sort(newestFirst)
        .map(toUpdate);
    },

    async listWatchUpdates(ownerId, watchId) {
      ownedWatch(ownerId, watchId);
      return [...updates.values()]
        .filter((update) => update.watchId === watchId && isLive(update))
        .sort(newestFirst)
        .map(toUpdate);
    },

    async unreadCount(ownerId) {
      return [...updates.values()].filter(
        (update) =>
          update.ownerId === ownerId && isLive(update) && !update.read,
      ).length;
    },

    async markUpdateRead(ownerId, id) {
      const update = ownedUpdate(ownerId, id);
      update.read = true;
      return toUpdate(clone(update));
    },

    async markAllUpdatesRead(ownerId) {
      for (const update of updates.values()) {
        if (update.ownerId === ownerId && isLive(update)) update.read = true;
      }
      return true;
    },

    async deleteWatchesForOwner(ownerId) {
      for (const [id, watch] of watches) {
        if (watch.ownerId !== ownerId) continue;
        watches.delete(id);
        checks.delete(id);
      }
      for (const [id, update] of updates) {
        if (update.ownerId === ownerId) {
          updates.delete(id);
          seenKeys.delete(update.dedupeKey);
        }
      }
      return true;
    },
  };
}

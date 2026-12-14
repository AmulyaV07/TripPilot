// Stores runs, stage records and the library, in memory or with Prisma.
import { seedGuides } from "./guides-seed.js";
import { createMemoryLibrary } from "./library-memory.js";
import { createPrismaLibrary } from "./library-prisma.js";
import { createMemoryWatchStore } from "../watch/store-memory.js";
import { createPrismaWatchStore } from "../watch/store-prisma.js";
import { createMemorySharing } from "../sharing/store-memory.js";
import { createPrismaSharing } from "../sharing/store-prisma.js";
import { createMemoryBookings } from "../bookings/store-memory.js";
import { createPrismaBookings } from "../bookings/store-prisma.js";
import { createMemoryMedia } from "../media/store-memory.js";
import { createPrismaMedia } from "../media/store-prisma.js";
import { createMemorySettings } from "../settings/store-memory.js";
import { createPrismaSettings } from "../settings/store-prisma.js";

export function createMemoryRepository({ clock } = {}) {
  const runs = new Map();
  const records = [];
  const clone = (value) =>
    value === undefined ? undefined : structuredClone(value);

  return {
    kind: "memory",
    async checkHealth() {},
    ...createMemoryLibrary({ seeds: seedGuides }),
    ...createMemoryWatchStore({ clock }),
    ...createMemorySharing(),
    ...createMemoryBookings(),
    ...createMemoryMedia(),
    ...createMemorySettings(),
    async createRun(run) {
      runs.set(run.id, clone(run));
      return clone(run);
    },
    async updateRun(id, patch) {
      const current = runs.get(id);
      if (!current) return null;
      const next = { ...current, ...clone(patch) };
      runs.set(id, next);
      return clone(next);
    },
    async getRun(id) {
      return clone(runs.get(id)) ?? null;
    },
    async listRuns() {
      return [...runs.values()]
        .sort((left, right) =>
          String(right.createdAt).localeCompare(String(left.createdAt)),
        )
        .map(clone);
    },
    async deleteRunsForOwner(ownerId) {
      for (const [id, run] of runs) {
        if (run.ownerId === ownerId) runs.delete(id);
      }
      for (let index = records.length - 1; index >= 0; index -= 1) {
        if (!runs.has(records[index].runId)) records.splice(index, 1);
      }
      return true;
    },
    async addStageRecord(record) {
      records.push(clone(record));
    },
    async listStageRecords(runId) {
      return records
        .filter((record) => record.runId === runId)
        .sort((left, right) => left.seq - right.seq)
        .map(clone);
    },
    async close() {},
  };
}

export async function createPrismaRepository(databaseUrl) {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
  return {
    kind: "prisma",
    async checkHealth() {
      await prisma.$queryRaw`SELECT 1`;
    },
    ...createPrismaLibrary(prisma),
    ...createPrismaWatchStore(prisma),
    ...createPrismaSharing(prisma),
    ...createPrismaBookings(prisma),
    ...createPrismaMedia(prisma),
    ...createPrismaSettings(prisma),
    async createRun(run) {
      return prisma.run.create({ data: run });
    },
    async updateRun(id, patch) {
      return prisma.run
        .update({ where: { id }, data: patch })
        .catch(() => null);
    },
    async getRun(id) {
      return prisma.run.findUnique({ where: { id } });
    },
    async listRuns() {
      return prisma.run.findMany({ orderBy: { createdAt: "desc" } });
    },
    async deleteRunsForOwner(ownerId) {
      await prisma.run.deleteMany({ where: { ownerId } });
      return true;
    },
    async addStageRecord(record) {
      await prisma.stageRecord.create({ data: record });
    },
    async listStageRecords(runId) {
      return prisma.stageRecord.findMany({
        where: { runId },
        orderBy: { seq: "asc" },
      });
    },
    async close() {
      await prisma.$disconnect();
    },
  };
}

export async function createRepository({ databaseUrl } = {}) {
  if (!databaseUrl) return createMemoryRepository();
  return createPrismaRepository(databaseUrl);
}

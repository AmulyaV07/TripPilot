// Prisma-backed booking records; mirrors the in-memory store.
import { randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";

const iso = (value) => new Date(value).toISOString();
const dateOnly = (value) => iso(value).slice(0, 10);

const toBooking = (row) => ({
  id: row.id,
  ownerId: row.ownerId,
  tripId: row.tripId,
  type: row.type,
  title: row.title,
  date: dateOnly(row.date),
  cost: row.cost,
  currency: row.currency,
  status: row.status,
  confirmationCode: row.confirmationCode ?? undefined,
  source: row.source,
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

export function createPrismaBookings(prisma) {
  const write = (input) => ({
    ...input,
    ...(input.date ? { date: new Date(`${input.date}T00:00:00.000Z`) } : {}),
  });

  return {
    async listTripBookings(tripId) {
      const rows = await prisma.booking.findMany({
        where: { tripId },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      });
      return rows.map(toBooking);
    },

    async getBooking(id) {
      const row = await prisma.booking.findUnique({ where: { id } });
      if (!row) throw notFound();
      return toBooking(row);
    },

    async createBooking(record) {
      const row = await prisma.booking.create({
        data: {
          ...write(record),
          id: record.id ?? `booking-${randomUUID()}`,
        },
      });
      return toBooking(row);
    },

    async updateBooking(id, patch) {
      const exists = await prisma.booking.findUnique({ where: { id } });
      if (!exists) throw notFound();
      const row = await prisma.booking.update({
        where: { id },
        data: write(patch),
      });
      return toBooking(row);
    },

    async deleteBookingsForOwner(ownerId) {
      await prisma.booking.deleteMany({ where: { ownerId } });
      return true;
    },

    async deleteBooking(id) {
      const exists = await prisma.booking.findUnique({ where: { id } });
      if (!exists) throw notFound();
      await prisma.booking.delete({ where: { id } });
      return true;
    },
  };
}

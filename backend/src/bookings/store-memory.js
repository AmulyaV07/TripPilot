// In-memory booking records; mirrors the Prisma store.
import { randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";

const clone = (value) => structuredClone(value);

const toBooking = (booking) => ({
  id: booking.id,
  ownerId: booking.ownerId,
  tripId: booking.tripId,
  type: booking.type,
  title: booking.title,
  date: booking.date,
  cost: booking.cost,
  currency: booking.currency,
  status: booking.status,
  confirmationCode: booking.confirmationCode ?? undefined,
  source: booking.source,
  createdAt: booking.createdAt,
  updatedAt: booking.updatedAt,
});

export function createMemoryBookings({ clock = () => Date.now() } = {}) {
  const bookings = new Map();
  const now = () => new Date(clock()).toISOString();

  return {
    async listTripBookings(tripId) {
      return [...bookings.values()]
        .filter((booking) => booking.tripId === tripId)
        .sort((left, right) => left.date.localeCompare(right.date))
        .map(clone)
        .map(toBooking);
    },

    async getBooking(id) {
      const booking = bookings.get(id);
      if (!booking) throw notFound();
      return toBooking(clone(booking));
    },

    async createBooking(record) {
      const stamp = now();
      const booking = {
        id: record.id ?? `booking-${randomUUID()}`,
        ownerId: record.ownerId,
        tripId: record.tripId,
        type: record.type,
        title: record.title,
        date: record.date,
        cost: record.cost,
        currency: record.currency,
        status: record.status,
        confirmationCode: record.confirmationCode,
        source: record.source ?? "manual",
        createdAt: stamp,
        updatedAt: stamp,
      };
      bookings.set(booking.id, booking);
      return toBooking(clone(booking));
    },

    async updateBooking(id, patch) {
      const booking = bookings.get(id);
      if (!booking) throw notFound();
      Object.assign(booking, clone(patch), { updatedAt: now() });
      return toBooking(clone(booking));
    },

    async deleteBooking(id) {
      if (!bookings.has(id)) throw notFound();
      bookings.delete(id);
      return true;
    },

    async deleteBookingsForOwner(ownerId) {
      for (const [id, booking] of bookings) {
        if (booking.ownerId === ownerId) bookings.delete(id);
      }
      return true;
    },
  };
}

// Builds the read-only public view of a trip; private fields never leave here.
import { publicTripSchema } from "@trippilot/shared/schemas";

// Prisma hands back Date objects; the store contract uses ISO strings.
const iso = (value) => (value instanceof Date ? value.toISOString() : value);

export function publicTrip(run) {
  const request = run.request ?? {};
  const final = run.result?.final ?? null;
  const breakdown = final?.breakdown ?? run.result?.budget ?? null;
  return publicTripSchema.parse({
    tripId: run.id,
    origin: request.origin,
    destination: request.destination,
    departureDate: request.departureDate,
    returnDate: request.returnDate,
    travelers: request.travelers,
    itinerary: final?.itinerary ?? null,
    cost: breakdown
      ? {
          total: breakdown.total,
          budget: breakdown.budget,
          currency: breakdown.currency,
        }
      : null,
    updatedAt: iso(run.finishedAt ?? run.createdAt),
  });
}

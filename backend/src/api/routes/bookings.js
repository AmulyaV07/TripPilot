// Booking records: owner and editor CRUD. TripPilot never books anything.
import {
  bookingInputSchema,
  bookingPatchSchema,
  bookingSchema,
} from "@trippilot/shared/schemas";
import { requireTripAccess } from "../access.js";

const invalid = (issues) => ({
  code: "INVALID_REQUEST",
  userMessage: "Some fields need another look.",
  issues: issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  })),
});

export function registerBookingRoutes(app, { repository }) {
  const owner = (request) => request.ownerId;
  const dto = (booking) => bookingSchema.parse(booking);

  const body = (schema, request, reply) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      reply.code(400).send(invalid(parsed.error.issues));
      return null;
    }
    return parsed.data;
  };

  const bookingFor = async (request) => {
    const booking = await repository.getBooking(request.params.id);
    await requireTripAccess(repository, booking.tripId, owner(request), {
      write: true,
    });
    return booking;
  };

  app.get("/api/trips/:tripId/bookings", async (request) => {
    await requireTripAccess(repository, request.params.tripId, owner(request));
    const bookings = await repository.listTripBookings(request.params.tripId);
    return bookings.map(dto);
  });

  app.post("/api/trips/:tripId/bookings", async (request, reply) => {
    const { run } = await requireTripAccess(
      repository,
      request.params.tripId,
      owner(request),
      { write: true },
    );
    const input = body(bookingInputSchema, request, reply);
    if (!input) return reply;
    const booking = await repository.createBooking({
      ...input,
      ownerId: run.ownerId ?? owner(request),
      tripId: run.id,
    });
    return reply.code(201).send(dto(booking));
  });

  app.patch("/api/bookings/:id", async (request, reply) => {
    await bookingFor(request);
    const input = body(bookingPatchSchema, request, reply);
    if (!input) return reply;
    const booking = await repository.updateBooking(request.params.id, input);
    return dto(booking);
  });

  app.delete("/api/bookings/:id", async (request) => {
    await bookingFor(request);
    await repository.deleteBooking(request.params.id);
    return { removed: true };
  });
}

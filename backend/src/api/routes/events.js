// Serves local events for a city and a date range.
import { eventsQuerySchema } from "@trippilot/shared/schemas";

export function registerEventRoutes(app, { events }) {
  app.get("/api/events", async (request, reply) => {
    const parsed = eventsQuerySchema.safeParse(request.query ?? {});
    if (!parsed.success) {
      return reply.code(400).send({
        code: "INVALID_REQUEST",
        userMessage: "Give a city and a valid start and end date.",
      });
    }
    return events.search(parsed.data);
  });
}

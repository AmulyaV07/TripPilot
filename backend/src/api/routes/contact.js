// Contact form: validated and acknowledged; the message is not stored.
import { contactSubmissionSchema } from "@trippilot/shared/schemas";

export function registerContactRoutes(app, { clock = () => Date.now() }) {
  app.post("/api/contact", async (request, reply) => {
    const parsed = contactSubmissionSchema.safeParse({
      ...request.body,
      createdAt: new Date(clock()).toISOString(),
    });
    if (!parsed.success) {
      return reply.code(400).send({
        code: "INVALID_REQUEST",
        userMessage: "Some fields need another look.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    // There is no mail provider yet, so nothing is sent or written to disk.
    return { received: true };
  });
}

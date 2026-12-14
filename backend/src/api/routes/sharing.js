// Share links, email invites and the public read-only trip view.
import {
  acceptInviteResultSchema,
  inviteInputSchema,
  inviteRolePatchSchema,
  publicTripSchema,
  shareLinkDtoSchema,
  tripInviteDtoSchema,
} from "@trippilot/shared/schemas";
import { publicTrip } from "../public-trip.js";

const invalid = (issues) => ({
  code: "INVALID_REQUEST",
  userMessage: "Some fields need another look.",
  issues: issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  })),
});

const missingTrip = {
  code: "NOT_FOUND",
  userMessage: "That trip does not exist.",
};

export function registerSharingRoutes(app, { repository }) {
  const owner = (request) => request.ownerId;

  const body = (schema, request, reply) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      reply.code(400).send(invalid(parsed.error.issues));
      return null;
    }
    return parsed.data;
  };

  // Only the trip's owner manages sharing.
  const ownedTrip = async (request, reply) => {
    const run = await repository.getRun(request.params.tripId);
    if (!run || run.ownerId !== owner(request)) {
      reply.code(404).send(missingTrip);
      return null;
    }
    return run;
  };

  app.get("/api/trips/:tripId/share", async (request, reply) => {
    const run = await ownedTrip(request, reply);
    if (!run) return reply;
    const share = await repository.getActiveShare(owner(request), run.id);
    return share ? shareLinkDtoSchema.parse(share) : null;
  });

  app.post("/api/trips/:tripId/share", async (request, reply) => {
    const run = await ownedTrip(request, reply);
    if (!run) return reply;
    const share = await repository.createShare(owner(request), run.id);
    return reply.code(201).send(shareLinkDtoSchema.parse(share));
  });

  app.post("/api/trips/:tripId/share/revoke", async (request, reply) => {
    const run = await ownedTrip(request, reply);
    if (!run) return reply;
    const result = await repository.revokeShare(owner(request), run.id);
    return { revoked: result.revoked };
  });

  app.get("/api/trips/:tripId/invites", async (request, reply) => {
    const run = await ownedTrip(request, reply);
    if (!run) return reply;
    const invites = await repository.listInvites(owner(request), run.id);
    return invites.map((invite) => tripInviteDtoSchema.parse(invite));
  });

  app.post("/api/trips/:tripId/invites", async (request, reply) => {
    const run = await ownedTrip(request, reply);
    if (!run) return reply;
    const input = body(inviteInputSchema, request, reply);
    if (!input) return reply;
    const invite = await repository.inviteToTrip(owner(request), run.id, input);
    return reply.code(201).send(tripInviteDtoSchema.parse(invite));
  });

  app.patch("/api/invites/:id", async (request, reply) => {
    const input = body(inviteRolePatchSchema, request, reply);
    if (!input) return reply;
    const invite = await repository.updateInviteRole(
      owner(request),
      request.params.id,
      input.role,
    );
    return tripInviteDtoSchema.parse(invite);
  });

  app.delete("/api/invites/:id", async (request) => {
    await repository.removeInvite(owner(request), request.params.id);
    return { removed: true };
  });

  app.post("/api/invites/:token/accept", async (request) => {
    const result = await repository.acceptInvite(
      request.params.token,
      owner(request),
    );
    return acceptInviteResultSchema.parse(result);
  });

  // Public: no cookie needed, and the projection holds nothing private.
  app.get("/api/share/trips/:token", async (request, reply) => {
    const share = await repository.getShareByToken(request.params.token);
    if (!share) {
      return reply.code(404).send({
        code: "NOT_FOUND",
        userMessage: "This shared trip is no longer available.",
      });
    }
    const run = await repository.getRun(share.tripId);
    if (!run) {
      return reply.code(404).send({
        code: "NOT_FOUND",
        userMessage: "This shared trip is no longer available.",
      });
    }
    return publicTripSchema.parse(publicTrip(run));
  });
}

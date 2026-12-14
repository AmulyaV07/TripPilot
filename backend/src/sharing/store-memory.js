// In-memory share links and invites; mirrors the Prisma store.
import { randomBytes, randomUUID } from "node:crypto";
import { LibraryError, notFound } from "../api/library-memory.js";

const newToken = () => randomBytes(18).toString("base64url");
const now = (clock) => new Date(clock()).toISOString();

const publicShare = (share) => ({
  token: share.token,
  active: !share.revokedAt,
  createdAt: share.createdAt,
  revokedAt: share.revokedAt ?? null,
});

const publicInvite = (invite) => ({
  id: invite.id,
  tripId: invite.tripId,
  email: invite.email,
  role: invite.role,
  status: invite.status,
  createdAt: invite.createdAt,
  invitePath: `/invite/${invite.token}`,
});

export function createMemorySharing({ clock = () => Date.now() } = {}) {
  const shares = [];
  const invites = new Map();

  const ownedInvite = (ownerId, id) => {
    const invite = invites.get(id);
    if (!invite || invite.ownerId !== ownerId) throw notFound();
    return invite;
  };

  return {
    async getActiveShare(ownerId, tripId) {
      const share = shares.find(
        (item) => item.tripId === tripId && !item.revokedAt,
      );
      return share ? publicShare(share) : null;
    },

    async createShare(ownerId, tripId) {
      const existing = shares.find(
        (item) => item.tripId === tripId && !item.revokedAt,
      );
      if (existing) return publicShare(existing);
      const share = {
        id: `share-${randomUUID()}`,
        tripId,
        ownerId,
        token: newToken(),
        createdAt: now(clock),
        revokedAt: null,
      };
      shares.push(share);
      return publicShare(share);
    },

    async revokeShare(ownerId, tripId) {
      const active = shares.filter(
        (item) =>
          item.tripId === tripId && !item.revokedAt && item.ownerId === ownerId,
      );
      for (const share of active) share.revokedAt = now(clock);
      return { revoked: active.length };
    },

    async getShareByToken(token) {
      return (
        shares.find((item) => item.token === token && !item.revokedAt) ?? null
      );
    },

    async listInvites(ownerId, tripId) {
      return [...invites.values()]
        .filter(
          (invite) => invite.tripId === tripId && invite.ownerId === ownerId,
        )
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map(publicInvite);
    },

    async inviteToTrip(ownerId, tripId, { email, role }) {
      const pending = [...invites.values()].find(
        (invite) =>
          invite.tripId === tripId &&
          invite.email === email &&
          invite.status === "pending",
      );
      if (pending) {
        pending.role = role;
        return publicInvite(pending);
      }
      const invite = {
        id: `invite-${randomUUID()}`,
        tripId,
        ownerId,
        email,
        role,
        status: "pending",
        token: newToken(),
        acceptedBy: null,
        acceptedAt: null,
        createdAt: now(clock),
      };
      invites.set(invite.id, invite);
      return publicInvite(invite);
    },

    async updateInviteRole(ownerId, id, role) {
      const invite = ownedInvite(ownerId, id);
      invite.role = role;
      return publicInvite(invite);
    },

    async removeInvite(ownerId, id) {
      ownedInvite(ownerId, id);
      invites.delete(id);
      return true;
    },

    async acceptInvite(token, visitorId) {
      const invite = [...invites.values()].find((item) => item.token === token);
      if (!invite) throw notFound();
      invite.status = "accepted";
      invite.acceptedBy = visitorId;
      invite.acceptedAt = now(clock);
      return { tripId: invite.tripId, role: invite.role, status: "accepted" };
    },

    async tripRole(tripId, visitorId) {
      const accepted = [...invites.values()].find(
        (invite) =>
          invite.tripId === tripId &&
          invite.status === "accepted" &&
          invite.acceptedBy === visitorId,
      );
      return accepted ? accepted.role : null;
    },

    async acceptedTripIds(visitorId) {
      return [
        ...new Set(
          [...invites.values()]
            .filter(
              (invite) =>
                invite.status === "accepted" && invite.acceptedBy === visitorId,
            )
            .map((invite) => invite.tripId),
        ),
      ];
    },

    async getInviteToken(id) {
      return invites.get(id)?.token ?? null;
    },

    async deleteSharingForOwner(ownerId) {
      for (let index = shares.length - 1; index >= 0; index -= 1) {
        if (shares[index].ownerId === ownerId) shares.splice(index, 1);
      }
      for (const [id, invite] of invites) {
        if (invite.ownerId === ownerId) invites.delete(id);
      }
      return true;
    },
  };
}

export { LibraryError };

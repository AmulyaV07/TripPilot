// Prisma-backed share links and invites; mirrors the in-memory contract.
import { randomBytes, randomUUID } from "node:crypto";
import { notFound } from "../api/library-memory.js";

const newToken = () => randomBytes(18).toString("base64url");
const iso = (value) => (value ? new Date(value).toISOString() : null);

const publicShare = (row) => ({
  token: row.token,
  active: !row.revokedAt,
  createdAt: iso(row.createdAt),
  revokedAt: iso(row.revokedAt),
});

const publicInvite = (row) => ({
  id: row.id,
  tripId: row.tripId,
  email: row.email,
  role: row.role,
  status: row.status,
  createdAt: iso(row.createdAt),
  invitePath: `/invite/${row.token}`,
});

export function createPrismaSharing(prisma, { clock = () => Date.now() } = {}) {
  const revoke = (ownerId, tripId) =>
    prisma.tripShare.updateMany({
      where: { tripId, ownerId, revokedAt: null },
      data: { revokedAt: new Date(clock()) },
    });

  return {
    async getActiveShare(ownerId, tripId) {
      const row = await prisma.tripShare.findFirst({
        where: { tripId, ownerId, revokedAt: null },
        orderBy: { createdAt: "desc" },
      });
      return row ? publicShare(row) : null;
    },

    async createShare(ownerId, tripId) {
      const existing = await prisma.tripShare.findFirst({
        where: { tripId, ownerId, revokedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (existing) return publicShare(existing);
      const row = await prisma.tripShare.create({
        data: {
          id: `share-${randomUUID()}`,
          tripId,
          ownerId,
          token: newToken(),
        },
      });
      return publicShare(row);
    },

    async revokeShare(ownerId, tripId) {
      const result = await revoke(ownerId, tripId);
      return { revoked: result.count };
    },

    async getShareByToken(token) {
      return prisma.tripShare.findFirst({
        where: { token, revokedAt: null },
      });
    },

    async listInvites(ownerId, tripId) {
      const rows = await prisma.tripInvite.findMany({
        where: { tripId, ownerId },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(publicInvite);
    },

    async inviteToTrip(ownerId, tripId, { email, role }) {
      const pending = await prisma.tripInvite.findFirst({
        where: { tripId, email, status: "pending" },
      });
      if (pending) {
        return publicInvite(
          await prisma.tripInvite.update({
            where: { id: pending.id },
            data: { role },
          }),
        );
      }
      return publicInvite(
        await prisma.tripInvite.create({
          data: {
            id: `invite-${randomUUID()}`,
            tripId,
            ownerId,
            email,
            role,
            token: newToken(),
          },
        }),
      );
    },

    async updateInviteRole(ownerId, id, role) {
      const row = await prisma.tripInvite.findUnique({ where: { id } });
      if (!row || row.ownerId !== ownerId) throw notFound();
      return publicInvite(
        await prisma.tripInvite.update({ where: { id }, data: { role } }),
      );
    },

    async removeInvite(ownerId, id) {
      const row = await prisma.tripInvite.findUnique({ where: { id } });
      if (!row || row.ownerId !== ownerId) throw notFound();
      await prisma.tripInvite.delete({ where: { id } });
      return true;
    },

    async acceptInvite(token, visitorId) {
      const row = await prisma.tripInvite.findUnique({ where: { token } });
      if (!row) throw notFound();
      const updated = await prisma.tripInvite.update({
        where: { id: row.id },
        data: {
          status: "accepted",
          acceptedBy: visitorId,
          acceptedAt: new Date(clock()),
        },
      });
      return {
        tripId: updated.tripId,
        role: updated.role,
        status: "accepted",
      };
    },

    async tripRole(tripId, visitorId) {
      const row = await prisma.tripInvite.findFirst({
        where: { tripId, acceptedBy: visitorId, status: "accepted" },
      });
      return row ? row.role : null;
    },

    async acceptedTripIds(visitorId) {
      const rows = await prisma.tripInvite.findMany({
        where: { acceptedBy: visitorId, status: "accepted" },
        select: { tripId: true },
      });
      return [...new Set(rows.map((row) => row.tripId))];
    },

    async getInviteToken(id) {
      const row = await prisma.tripInvite.findUnique({ where: { id } });
      return row?.token ?? null;
    },

    async deleteSharingForOwner(ownerId) {
      await prisma.tripInvite.deleteMany({ where: { ownerId } });
      await prisma.tripShare.deleteMany({ where: { ownerId } });
      return true;
    },
  };
}

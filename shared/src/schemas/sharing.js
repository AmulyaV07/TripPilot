// Sharing contracts: public trip projection, share links and invites.
import { z } from "zod";
import { itinerarySchema } from "./trip.js";

const citySchema = z.object({
  city: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(100).optional(),
});

export const inviteRoleSchema = z.enum(["viewer", "editor"]);
export const inviteStatusSchema = z.enum(["pending", "accepted"]);

// Everything a public link may show. Notes, emails, confirmation codes,
// receipts and media are deliberately absent.
export const publicTripSchema = z.object({
  tripId: z.string().min(1),
  origin: citySchema,
  destination: citySchema,
  departureDate: z.iso.date(),
  returnDate: z.iso.date(),
  travelers: z.number().int().positive(),
  itinerary: itinerarySchema.nullable().default(null),
  cost: z
    .object({
      total: z.number().nonnegative(),
      budget: z.number().nonnegative(),
      currency: z.enum(["INR", "USD", "EUR", "GBP"]),
    })
    .nullable()
    .default(null),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const shareLinkDtoSchema = z.object({
  token: z.string().min(8),
  active: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
  revokedAt: z.iso.datetime({ offset: true }).nullable().default(null),
});

export const inviteInputSchema = z.object({
  email: z.email().trim().toLowerCase(),
  role: inviteRoleSchema.default("viewer"),
});

export const inviteRolePatchSchema = z.object({ role: inviteRoleSchema });

export const tripInviteDtoSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  email: z.email().trim().toLowerCase(),
  role: inviteRoleSchema,
  status: inviteStatusSchema,
  createdAt: z.iso.datetime({ offset: true }),
  invitePath: z.string().min(1),
});

export const acceptInviteResultSchema = z.object({
  tripId: z.string().min(1),
  role: inviteRoleSchema,
  status: inviteStatusSchema,
});

/** @typedef {import("zod").infer<typeof publicTripSchema>} PublicTrip */

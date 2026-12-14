// Defines shared ui validation contracts.
import { z } from "zod";
import { itinerarySchema, placeEntitySchema } from "./trip.js";
import { transportModeSchema } from "./transport.js";
import { guideSchema } from "./library.js";

export {
  transportComfortSchema,
  transportModeSchema,
  transportOptionSchema,
  transportPickLabelSchema,
  transportPickSchema,
} from "./transport.js";
export const runScenarioSchema = z.enum([
  "happy",
  "atlantis",
  "past_date",
  "weather_down",
  "transport_down",
  "budget_too_low",
  "hallucination",
]);
// Country is optional here too: the planner resolves it, and a typed city may not have one yet.
const citySchema = z.object({
  city: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(100).optional(),
});
export const tripSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  origin: citySchema,
  destination: citySchema,
  departureDate: z.iso.date(),
  returnDate: z.iso.date(),
  travelers: z.number().int().min(1).max(12),
  budget: z.number().nonnegative(),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  status: z.enum(["planning", "ready", "failed"]).default("ready"),
  itinerary: itinerarySchema.optional(),
  placeIds: z.array(z.string().min(1)).default([]),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const chatMessageSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
});
export const chatThreadSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const tripMediaSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  name: z.string().min(1).max(255),
  type: z.enum([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
  ]),
  size: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  addedAt: z.iso.datetime({ offset: true }),
});
export const tripPreferenceSchema = z.object({
  tripId: z.string().min(1),
  pace: z.enum(["relaxed", "balanced", "full"]).optional(),
  dietary: z.array(z.string().min(1)).default([]),
  budgetLevel: z.enum(["economy", "balanced", "premium"]).optional(),
  avoid: z.array(z.string().min(1)).default([]),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const shareLinkSchema = z.object({
  tripId: z.string().min(1),
  token: z.string().min(8),
  active: z.boolean().default(true),
  createdAt: z.iso.datetime({ offset: true }),
  revokedAt: z.iso.datetime({ offset: true }).optional(),
});
export const tripInviteSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  email: z.email().trim().toLowerCase(),
  role: z.enum(["viewer", "editor"]),
  invitedBy: z.string().min(1).default("you@trippilot.app"),
  status: z.enum(["pending", "accepted"]).default("pending"),
  createdAt: z.iso.datetime({ offset: true }),
});
export const savedPlaceSchema = placeEntitySchema.extend({
  savedAt: z.iso.datetime({ offset: true }),
  note: z.string().optional(),
});
export const discoverySchema = placeEntitySchema.extend({
  type: z.enum(["restaurant", "attraction", "event"]),
  image: z.string().min(1),
  category: z.string().min(1),
  rating: z.number().min(0).max(5),
  priceLevel: z.number().int().min(1).max(4),
});
export {
  collectionInputSchema,
  collectionItemInputSchema,
  collectionItemSchema,
  collectionPatchSchema,
  collectionReorderSchema,
  collectionSchema,
  guideInputSchema,
  guidePatchSchema,
  guidePlaceSchema,
  guidePublishSchema,
  guideSaveResultSchema,
  guideSchema,
  guideSearchSchema,
  guideStatusSchema,
  savedPlaceInputSchema,
} from "./library.js";
export const bookingSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  type: z.enum(["transport", "stay", "activity"]),
  title: z.string().min(1),
  date: z.iso.date(),
  cost: z.number().nonnegative(),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  status: z.enum(["idea", "planned", "booked", "cancelled"]),
  confirmationCode: z.string().optional(),
  source: z.enum(["manual", "receipt"]).default("manual"),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
});
export const agentSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["flight-price-watch", "new-restaurants", "weather-alert"]),
  destination: z.string().min(1),
  schedule: z.enum(["daily", "weekly"]),
  status: z.enum(["active", "paused"]).default("active"),
  createdAt: z.iso.datetime({ offset: true }),
});
export const updateSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1).optional(),
  title: z.string().min(1),
  body: z.string().min(1),
  createdAt: z.iso.datetime({ offset: true }),
  read: z.boolean().default(false),
});
export const watchSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  kind: z.enum(["price", "weather", "availability"]),
  targetId: z.string().min(1),
  active: z.boolean(),
  lastCheckedAt: z.iso.datetime({ offset: true }).optional(),
});
export const profileSchema = z.object({
  name: z.string().min(1).max(100),
  avatarUrl: z.string().optional(),
  homeCity: z.string().optional(),
  homeAddress: z.string().optional(),
  workAddress: z.string().optional(),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const assistantSettingsSchema = z.object({
  name: z.string().min(1).max(60),
  tone: z.enum(["friendly", "concise", "formal"]),
  proactivity: z.enum(["low", "balanced", "high"]),
  confirmBeforeSaving: z.boolean().default(true),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const notificationSettingsSchema = z.object({
  priceAlerts: z.object({ inApp: z.boolean(), email: z.boolean() }),
  weatherAlerts: z.object({ inApp: z.boolean(), email: z.boolean() }),
  tripReminders: z.object({ inApp: z.boolean(), email: z.boolean() }),
  productNews: z.object({ inApp: z.boolean(), email: z.boolean() }),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const rememberedPreferenceSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.string().min(1),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const userPreferencesSchema = z.object({
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  pace: z.enum(["relaxed", "balanced", "full"]),
  defaultTravelers: z.number().int().min(1).max(12),
  dietary: z.array(z.string()),
  accessibility: z.array(z.string()),
  emailUpdates: z.boolean(),
  // Empty means no preference; the budget stage then picks the cheapest.
  preferredTransportModes: z.array(transportModeSchema).default([]),
});
export const notificationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  createdAt: z.iso.datetime({ offset: true }),
  read: z.boolean().default(false),
  href: z.string().optional(),
});

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().toLowerCase(),
  topic: z.enum(["general", "support", "partnership", "press"]),
  message: z.string().trim().min(10).max(2000),
  createdAt: z.iso.datetime({ offset: true }),
});
export const searchResultsSchema = z.object({
  trips: z.array(tripSchema),
  places: z.array(savedPlaceSchema),
  guides: z.array(guideSchema),
});

/** @typedef {import("zod").infer<typeof runScenarioSchema>} RunScenario */
/** @typedef {import("zod").infer<typeof tripSchema>} Trip */
/** @typedef {import("zod").infer<typeof chatMessageSchema>} ChatMessage */
/** @typedef {import("zod").infer<typeof savedPlaceSchema>} SavedPlace */
/** @typedef {import("zod").infer<typeof discoverySchema>} Discovery */
/** @typedef {import("./library.js").Collection} Collection */
/** @typedef {import("zod").infer<typeof bookingSchema>} Booking */
/** @typedef {import("zod").infer<typeof updateSchema>} Update */
/** @typedef {import("zod").infer<typeof watchSchema>} Watch */
/** @typedef {import("zod").infer<typeof userPreferencesSchema>} UserPreferences */
/** @typedef {import("zod").infer<typeof notificationSchema>} Notification */
/** @typedef {import("./library.js").Guide} Guide */
/** @typedef {import("zod").infer<typeof contactSubmissionSchema>} ContactSubmission */
/** @typedef {import("zod").infer<typeof searchResultsSchema>} SearchResults */

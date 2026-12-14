// Watch agents and their updates: contracts for the checks, API and screens.
import { z } from "zod";
import { cityQuerySchema } from "./tools.js";

const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);

// Text a person typed: length cap, no tags, no control bytes.
const clean = (value) =>
  value
    .replaceAll(/<[^>]*>/g, "")
    .split("")
    .filter((character) => character.charCodeAt(0) >= 32)
    .join("")
    .replaceAll(/\s+/g, " ")
    .trim();
const personText = (max) => z.string().max(max).transform(clean);
const jsonObjectSchema = z.record(z.string(), z.unknown());

export const watchKindSchema = z.enum([
  "flight-price",
  "weather-alert",
  "new-places",
]);
export const watchScheduleSchema = z.enum(["daily", "weekly"]);
export const watchStatusSchema = z.enum([
  "active",
  "paused",
  "expired",
  "unsupported",
]);

// Each kind keeps exactly the inputs its provider call needs.
export const watchTargetSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("flight-price"),
    origin: cityQuerySchema,
    destination: cityQuerySchema,
    date: z.iso.date(),
    travelers: z.number().int().min(1).max(12).default(1),
  }),
  z.object({
    type: z.literal("weather-alert"),
    lat: latitude,
    lng: longitude,
    placeName: z.string().trim().min(1).optional(),
    locationSource: z.string().min(1).optional(),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
  }),
  z.object({
    type: z.literal("new-places"),
    lat: latitude,
    lng: longitude,
    placeName: z.string().trim().min(1).optional(),
    locationSource: z.string().min(1).optional(),
    radiusMeters: z.number().int().positive().max(50000).default(15000),
  }),
]);

const namedWatchTargetSchema = z.discriminatedUnion("type", [
  watchTargetSchema.options[1]
    .omit({ lat: true, lng: true, placeName: true, locationSource: true })
    .extend({ place: cityQuerySchema }),
  watchTargetSchema.options[2]
    .omit({ lat: true, lng: true, placeName: true, locationSource: true })
    .extend({ place: cityQuerySchema }),
]);

export const watchCreateSchema = z
  .object({
    kind: watchKindSchema,
    schedule: watchScheduleSchema.default("daily"),
    // Development only: lets a watch run every few minutes.
    intervalMinutes: z.number().int().min(1).max(10080).optional(),
    tripId: z.string().min(1).max(120).optional(),
    label: personText(80).optional(),
    target: z.union([watchTargetSchema, namedWatchTargetSchema]),
  })
  .superRefine((value, context) => {
    if (value.target.type !== value.kind) {
      context.addIssue({
        code: "custom",
        path: ["target"],
        message: `A ${value.kind} watch needs a matching target.`,
      });
    }
    if (
      value.target.type === "weather-alert" &&
      value.target.endDate < value.target.startDate
    ) {
      context.addIssue({
        code: "custom",
        path: ["target", "endDate"],
        message: "The last day cannot be before the first day.",
      });
    }
  });

export const watchPatchSchema = z.object({
  status: z.enum(["active", "paused"]),
});

export const agentWatchSchema = z.object({
  id: z.string().min(1),
  kind: watchKindSchema,
  label: z.string().min(1),
  tripId: z.string().min(1).optional(),
  schedule: watchScheduleSchema,
  intervalMinutes: z.number().int().positive().nullable().default(null),
  status: watchStatusSchema,
  active: z.boolean(),
  target: watchTargetSchema,
  baseline: jsonObjectSchema.nullable().default(null),
  lastCheckedAt: z.iso.datetime({ offset: true }).nullable().default(null),
  nextCheckAt: z.iso.datetime({ offset: true }).nullable().default(null),
  lastError: z.string().nullable().default(null),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const watchUpdateSchema = z.object({
  id: z.string().min(1),
  watchId: z.string().min(1),
  kind: watchKindSchema,
  tripId: z.string().min(1).optional(),
  title: z.string().min(1),
  body: z.string().min(1),
  data: jsonObjectSchema.optional(),
  createdAt: z.iso.datetime({ offset: true }),
  read: z.boolean().default(false),
});

export const unreadCountSchema = z.object({
  count: z.number().int().nonnegative(),
});

export const watchCheckSchema = z.object({
  id: z.string().min(1),
  checkedAt: z.iso.datetime(),
  outcome: z.enum(["clear", "rain", "waiting", "expired", "error"]),
  message: z.string(),
  source: z.enum(["open-meteo", "open-meteo (cached)"]).optional(),
  fetchedAt: z.iso.datetime().optional(),
  forecastStart: z.iso.date().optional(),
  forecastEnd: z.iso.date().optional(),
});

export const watchCapabilitiesSchema = z.object({
  weatherAvailable: z.boolean(),
  schedulerEnabled: z.boolean(),
  tickMs: z.number().int().positive(),
  rainThresholdMm: z.number().nonnegative(),
  persistent: z.boolean(),
});

export const watchCheckSummarySchema = z.object({
  checked: z.number().int().nonnegative(),
  created: z.number().int().nonnegative(),
  capped: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
});

/** @typedef {import("zod").infer<typeof agentWatchSchema>} AgentWatch */
/** @typedef {import("zod").infer<typeof watchUpdateSchema>} WatchUpdate */
/** @typedef {import("zod").infer<typeof watchCreateSchema>} WatchCreate */

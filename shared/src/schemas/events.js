// Defines shared events validation contracts.
import { z } from "zod";
import { placeEntitySchema, itinerarySchema } from "./trip.js";
import { stageStatusSchema } from "./stage.js";
export const runIdSchema = z.string().min(1);
export const runEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("run.started"),
    runId: runIdSchema,
    summary: z.string().min(1),
  }),
  z.object({
    type: z.literal("stage.started"),
    runId: runIdSchema,
    stage: z.string().min(1),
  }),
  z.object({
    type: z.literal("stage.completed"),
    runId: runIdSchema,
    stage: z.string().min(1),
    status: stageStatusSchema,
    durationMs: z.number().nonnegative(),
    summary: z.string().min(1),
  }),
  z.object({
    type: z.literal("message.delta"),
    runId: runIdSchema,
    text: z.string(),
  }),
  z.object({
    type: z.literal("places.found"),
    runId: runIdSchema,
    places: z.array(placeEntitySchema),
  }),
  z.object({
    type: z.literal("itinerary.ready"),
    runId: runIdSchema,
    itinerary: itinerarySchema,
  }),
  z.object({
    type: z.literal("run.completed"),
    runId: runIdSchema,
    status: z.enum(["ok", "partial"]),
    totalCost: z.number().nonnegative(),
    budgetUsed: z.number().nonnegative(),
  }),
  z.object({
    type: z.literal("run.failed"),
    runId: runIdSchema,
    reason: z.enum(["ValidationError", "UpstreamError", "GateFailure"]),
    message: z.string().min(1),
  }),
]);
// The API closes a stream with this event; it is not a graph stage event.
export const doneEventSchema = z.object({
  type: z.literal("done"),
  runId: runIdSchema,
  status: z.string().min(1),
  result: z.unknown().nullable().optional(),
  failure: z.unknown().nullable().optional(),
});

export const runStreamEventSchema = z.union([runEventSchema, doneEventSchema]);

/** @typedef {import("zod").infer<typeof runEventSchema>} RunEvent */
/** @typedef {import("zod").infer<typeof doneEventSchema>} DoneEvent */
/** @typedef {import("zod").infer<typeof runStreamEventSchema>} RunStreamEvent */

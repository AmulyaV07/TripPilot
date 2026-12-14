// Local events search: a city and a date range in, honest listings out.
import { z } from "zod";

export const eventsQuerySchema = z.object({
  city: z.string().trim().min(1).max(100),
  from: z.iso.date(),
  to: z.iso.date(),
});

export const localEventSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  date: z.iso.date(),
  time: z.string().max(20).nullable(),
  venue: z.string().max(160).nullable(),
  city: z.string().max(100).nullable(),
  url: z.string().url(),
  imageUrl: z.string().url().nullable(),
});

export const localEventsOutputSchema = z.object({
  events: z.array(localEventSchema),
  source: z.enum(["ticketmaster", "fixtures", "none"]),
  // Set when the list is empty or incomplete, so the screen can be honest.
  note: z.string().max(240).nullable(),
});

/** @typedef {import("zod").infer<typeof localEventSchema>} LocalEvent */

// Lists events through Ticketmaster, or a fixture set in demo mode.
import {
  UpstreamError,
  eventsQuerySchema,
  localEventsOutputSchema,
  localEventSchema,
} from "@trippilot/shared/schemas";
import { defineTool } from "./tool.js";
import { z } from "zod";

const listingsSchema = z.object({
  _embedded: z.object({ events: z.array(z.unknown()) }).optional(),
});

// Fixtures cover some cities only, so an uncovered city stays empty.
const fixtureEvents = [
  {
    id: "fixture-goa-sunset",
    name: "Sunset Sessions at Chapora",
    date: "2027-04-02",
    time: "18:30",
    venue: "Chapora Fort",
    city: "Goa",
    url: "https://www.ticketmaster.com/discover",
    imageUrl: null,
  },
  {
    id: "fixture-goa-art-walk",
    name: "Fontainhas Art Walk",
    date: "2027-04-03",
    time: "10:00",
    venue: "Fontainhas",
    city: "Goa",
    url: "https://www.ticketmaster.com/discover",
    imageUrl: null,
  },
  {
    id: "fixture-blr-market",
    name: "Weekend Design Market",
    date: "2027-04-03",
    time: "11:00",
    venue: "Jayamahal Palace",
    city: "Bengaluru",
    url: "https://www.ticketmaster.com/discover",
    imageUrl: null,
  },
];

const matches = (event, city, from, to) =>
  event.city.toLocaleLowerCase() === city.toLocaleLowerCase() &&
  event.date >= from &&
  event.date <= to;

export function createMockEventsTool() {
  return defineTool({
    name: "events",
    inputSchema: eventsQuerySchema,
    outputSchema: localEventsOutputSchema,
    handler({ city, from, to }) {
      const events = fixtureEvents.filter((event) =>
        matches(event, city, from, to),
      );
      return {
        events,
        source: "fixtures",
        note: events.length
          ? null
          : `No listed events in ${city} for these dates.`,
      };
    },
  });
}

const toEvent = (raw) => {
  const date = raw?.dates?.start?.localDate;
  const url = raw?.url;
  if (!raw?.id || !raw?.name || !date || !url) return null;
  return {
    id: String(raw.id),
    name: String(raw.name),
    date,
    time: raw?.dates?.start?.localTime?.slice(0, 5) ?? null,
    venue: raw?._embedded?.venues?.[0]?.name ?? null,
    city: raw?._embedded?.venues?.[0]?.city?.name ?? null,
    url,
    imageUrl: raw?.images?.[0]?.url ?? null,
  };
};

export function createEventsTool({ client, config }) {
  return defineTool({
    name: "events",
    inputSchema: eventsQuerySchema,
    outputSchema: localEventsOutputSchema,
    async handler({ city, from, to }) {
      if (!config.TICKETMASTER_API_KEY) {
        throw new UpstreamError("events: no Ticketmaster API key is set");
      }
      const url =
        `${config.TICKETMASTER_BASE_URL}/discovery/v2/events.json` +
        `?city=${encodeURIComponent(city.split(",")[0].trim())}` +
        `&startDateTime=${from}T00:00:00Z&endDateTime=${to}T23:59:59Z` +
        `&size=20&sort=date,asc` +
        `&apikey=${encodeURIComponent(config.TICKETMASTER_API_KEY)}`;
      const json = await client.getJson(url, {
        cacheKey: `events:${city}:${from}:${to}`,
        ttlMs: config.TOOL_CACHE_TTL_MS,
        validate: (value) => listingsSchema.parse(value),
      });
      const raw = json?._embedded?.events ?? [];
      const events = raw.flatMap((entry) => {
        const event = localEventSchema.safeParse(toEvent(entry));
        if (
          !event.success ||
          event.data.date < from ||
          event.data.date > to ||
          !/^https?:\/\//i.test(event.data.url)
        )
          return [];
        return [event.data];
      });
      return {
        events,
        source: "ticketmaster",
        note: events.length
          ? null
          : `No listed events in ${city} for these dates. Ticketmaster may not cover this city.`,
      };
    },
  });
}

// Discovers landmarks near a city through the Wikipedia search API.
import {
  attractionsInputSchema,
  attractionsOutputSchema,
} from "@trippilot/shared/schemas";
import { z } from "zod";
import { haversineKm } from "./geo.js";
import { defineTool } from "./tool.js";

const MAX_PLACES = 10;
// The wider radius is only used where little is found close to the city.
const RADII_KM = [20, 60];
const ENOUGH = 5;
const responseSchema = z.object({
  query: z.object({ pages: z.array(z.unknown()) }).optional(),
});
const pageSchema = z.object({
  pageid: z.number().int(),
  index: z.number().int(),
  title: z.string().min(1),
  description: z.string().default(""),
  fullurl: z.url(),
  coordinates: z.array(z.object({ lat: z.number(), lon: z.number() })).min(1),
});
const sights =
  /\b(fort|palace|mahal|museum|temple|mandir|observator(y|ies)|garden|park|lake|monument|tomb|mausoleum|church|cathedral|basilica|mosque|masjid|gurdwara|zoo|gallery|memorial|beach|heritage|waterfall|caves?|stepwell|minar|bazaar|falls|dam\b|science cent|ghat|ashram|haveli|gate|imambara|sanctuary|planetarium|biological park)/i;
const notSights =
  /\b(world trade park|station|constituency|school|universit|institute|college|airport|district|development block|census town|stadium|hospital|bombing|attack|riot|company|assembly|neighbourhood|locality|suburb|village|railway|metro|road|office|shopping|mall|trade cent|bank|hotel|award|film)/i;

export function createWikipediaAttractionsTool({ client, config }) {
  return defineTool({
    name: "attractions",
    inputSchema: attractionsInputSchema,
    outputSchema: attractionsOutputSchema,
    async handler({ lat, lng }) {
      let cached = false;
      const request = async (cacheKey, params) => {
        const url = new URL("/w/api.php", config.WIKIPEDIA_BASE_URL);
        url.search = new URLSearchParams({
          action: "query",
          format: "json",
          formatversion: "2",
          ...params,
        });
        return client.getJson(url, {
          headers: {
            accept: "application/json",
            "user-agent": config.HTTP_USER_AGENT,
          },
          cacheKey,
          ttlMs: Math.max(config.TOOL_CACHE_TTL_MS ?? 0, 3_600_000),
          validate: (json) => responseSchema.parse(json),
          onCache: () => {
            cached = true;
          },
        });
      };
      const search = async (radiusKm) => {
        const body = await request(`wikipedia:${lat}:${lng}:${radiusKm}`, {
          generator: "search",
          gsrsearch: `nearcoord:${radiusKm}km,${lat},${lng}`,
          gsrsort: "incoming_links_desc",
          gsrlimit: radiusKm > RADII_KM[0] ? "200" : "50",
          prop: "coordinates|description|info",
          inprop: "url",
          colimit: "max",
        });
        return (body.query?.pages ?? [])
          .flatMap((raw) => {
            const page = pageSchema.safeParse(raw);
            return page.success ? [page.data] : [];
          })
          .sort((left, right) => left.index - right.index)
          .filter(({ title, description, coordinates: [point] }) => {
            const text = `${title} ${description}`;
            return (
              sights.test(text) &&
              !notSights.test(text) &&
              haversineKm({ lat, lng }, { lat: point.lat, lng: point.lon }) <=
                radiusKm
            );
          });
      };
      let pages = await search(RADII_KM[0]);
      if (pages.length < ENOUGH) pages = await search(RADII_KM[1]);
      pages = pages.slice(0, MAX_PLACES + 2);
      // Photos are a nicety: a failed lookup leaves the places without them.
      const photos = new Map();
      if (pages.length) {
        try {
          const ids = pages.map(({ pageid }) => pageid).join("|");
          const body = await request(`wikipedia-photos:${ids}`, {
            pageids: ids,
            prop: "pageimages",
            piprop: "thumbnail",
            pithumbsize: "640",
            pilimit: "max",
          });
          for (const page of body.query?.pages ?? [])
            if (page.thumbnail?.source)
              photos.set(page.pageid, page.thumbnail.source);
        } catch {
          photos.clear();
        }
      }
      const source = `Wikipedia (CC BY-SA)${cached ? " · cached" : ""}`;
      const fetchedAt = new Date().toISOString();
      const places = pages.map(
        ({ pageid, title, description, fullurl, coordinates: [point] }) => ({
          id: `wiki-${pageid}`,
          name: title.replace(/,[^,]*$/, ""),
          lat: point.lat,
          lng: point.lon,
          type: "attraction",
          description,
          source,
          sourceUrl: fullurl,
          ...(photos.has(pageid) ? { image: photos.get(pageid) } : {}),
          fetchedAt,
          confidence: "medium",
        }),
      );
      const seen = new Set();
      const unique = places.filter(({ name }) => {
        const key = name.toLowerCase();
        return seen.has(key) ? false : seen.add(key);
      });
      return { places: unique.slice(0, MAX_PLACES), source };
    },
  });
}

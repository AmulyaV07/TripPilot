// Provides daily weather through Open-Meteo or a deterministic fixture series.
import {
  UpstreamError,
  coordinatesSchema,
  weatherInputSchema,
  weatherOutputSchema,
} from "@trippilot/shared/schemas";
import { z } from "zod";
import { defineTool } from "./tool.js";
import { dateInTimezone, eachDate, parseDate, toDateString } from "./dates.js";

const summaryByCode = new Map([
  [0, "Clear"],
  [1, "Mostly clear"],
  [2, "Partly cloudy"],
  [3, "Overcast"],
  [45, "Fog"],
  [51, "Light drizzle"],
  [61, "Light rain"],
  [63, "Rain"],
  [65, "Heavy rain"],
  [80, "Showers"],
  [95, "Thunderstorm"],
]);

const round1 = (value) => Math.round(Number(value) * 10) / 10;

const forecastSchema = z.object({
  daily: z.object({
    time: z.array(z.iso.date()).min(1).max(16),
    temperature_2m_min: z.array(z.number().nullable()),
    temperature_2m_max: z.array(z.number().nullable()),
    precipitation_sum: z.array(z.number().nonnegative().nullable()),
    weather_code: z.array(z.number().int().nullable()),
  }),
});

export function createWeatherTool({ client, config }) {
  return defineTool({
    name: "weather",
    inputSchema: weatherInputSchema,
    outputSchema: weatherOutputSchema,
    async handler({ lat, lng, startDate, endDate }) {
      let cached = false;
      const url =
        `${config.WEATHER_BASE_URL}/v1/forecast?latitude=${lat}&longitude=${lng}` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code` +
        "&timezone=auto&forecast_days=16";
      const json = await client.getJson(url, {
        cacheKey: `weather:${lat}:${lng}`,
        ttlMs: config.TOOL_CACHE_TTL_MS,
        onCache: () => {
          cached = true;
        },
        validate(value) {
          const parsed = forecastSchema.parse(value);
          const { time, ...series } = parsed.daily;
          const consecutive = eachDate(
            time[0],
            toDateString(
              new Date(
                parseDate(time[0]).getTime() + (time.length - 1) * 86_400_000,
              ),
            ),
          );
          if (
            time.length !== consecutive.length ||
            time.some((date, i) => date !== consecutive[i]) ||
            Object.values(series).some(
              (values) => values.length !== time.length,
            )
          ) {
            throw new UpstreamError(
              "Weather response contained invalid daily coverage",
            );
          }
          return parsed;
        },
      });
      const { daily } = json;
      const available = daily.time.flatMap((date, index) => {
        const min = daily.temperature_2m_min[index];
        const max = daily.temperature_2m_max[index];
        const rain = daily.precipitation_sum[index];
        const code = daily.weather_code[index];
        if (
          min === null ||
          max === null ||
          rain === null ||
          code === null ||
          min > max
        )
          return [];
        return [
          {
            date,
            minC: round1(min),
            maxC: round1(max),
            summary: summaryByCode.get(code) ?? "Mixed conditions",
            precipitationMm: round1(rain),
          },
        ];
      });
      if (!available.length)
        throw new UpstreamError("Weather service returned no daily readings");
      return {
        days: available.filter(
          ({ date }) => date >= startDate && date <= endDate,
        ),
        forecastWindow: { from: available[0].date, to: available.at(-1).date },
        source: cached ? "open-meteo (cached)" : "open-meteo",
      };
    },
  });
}

const watchForecastResponseSchema = z.object({
  timezone: z.string().min(1),
  daily_units: z.object({ precipitation_sum: z.literal("mm") }),
  daily: z.object({
    time: z.array(z.iso.date()).min(1).max(16),
    precipitation_sum: z
      .array(z.number().nonnegative().nullable())
      .min(1)
      .max(16),
  }),
});

export function createWatchForecast({ client, config, now = Date.now }) {
  return async (input) => {
    const { lat, lng } = coordinatesSchema.parse(input);
    let cached = false;
    const url =
      `${config.WEATHER_BASE_URL}/v1/forecast?latitude=${lat}&longitude=${lng}` +
      "&daily=precipitation_sum&timezone=auto&precipitation_unit=mm&forecast_days=16";
    const reading = await client.getJson(url, {
      cacheKey: `watch-forecast:${lat}:${lng}`,
      ttlMs: config.TOOL_CACHE_TTL_MS,
      onCache: () => {
        cached = true;
      },
      validate(payload) {
        const { timezone, daily } = watchForecastResponseSchema.parse(payload);
        const { time, precipitation_sum: precipitation } = daily;
        const retrieved = now();
        const start = dateInTimezone(retrieved, timezone);
        const expected = eachDate(
          start,
          toDateString(
            new Date(
              parseDate(start).getTime() + (time.length - 1) * 86_400_000,
            ),
          ),
        );
        const firstMissing = precipitation.indexOf(null);
        const coverage =
          firstMissing === -1 ? precipitation.length : firstMissing;
        if (
          time.length !== precipitation.length ||
          time.some((date, index) => date !== expected[index]) ||
          !coverage ||
          precipitation.slice(coverage).some((amount) => amount !== null)
        )
          throw new UpstreamError(
            "Weather response has invalid or incomplete daily coverage",
          );

        return {
          days: time.slice(0, coverage).map((date, index) => ({
            date,
            precipitationMm: precipitation[index],
          })),
          timezone,
          fetchedAt: new Date(retrieved).toISOString(),
        };
      },
    });
    return {
      ...reading,
      source: cached ? "open-meteo (cached)" : "open-meteo",
    };
  };
}

function hashText(text) {
  let hash = 7;
  for (const character of text) {
    hash = (hash * 31 + character.codePointAt(0)) % 100_003;
  }
  return hash;
}

const fixtureSummaries = [
  "Clear",
  "Mostly clear",
  "Partly cloudy",
  "Light showers",
  "Warm with clouds",
];

export function createMockWeatherTool() {
  return defineTool({
    name: "weather",
    inputSchema: weatherInputSchema,
    outputSchema: weatherOutputSchema,
    handler({ lat, lng, startDate, endDate }) {
      const key = `${lat.toFixed(2)}:${lng.toFixed(2)}`;
      return {
        days: eachDate(startDate, endDate).map((date) => {
          const seed = hashText(`${key}:${date}`);
          const maxC = 28 + (seed % 5);
          return {
            date,
            minC: maxC - 6 - (seed % 3),
            maxC,
            summary: fixtureSummaries[seed % fixtureSummaries.length],
            precipitationMm: round1((seed % 4) * 0.8),
          };
        }),
        source: "fixtures",
      };
    },
  });
}

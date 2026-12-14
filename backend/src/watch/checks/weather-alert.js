import { z } from "zod";
import { liveAlertPrefix } from "../schedule.js";
import {
  dateInTimezone,
  eachDate,
  parseDate,
  toDateString,
} from "../../tools/dates.js";

const forecastSchema = z.object({
  source: z.enum(["open-meteo", "open-meteo (cached)"]),
  fetchedAt: z.iso.datetime(),
  timezone: z.string().min(1),
  days: z
    .array(
      z.object({
        date: z.iso.date(),
        precipitationMm: z.number().nonnegative(),
      }),
    )
    .min(1)
    .max(16),
});

export async function run({ watch, tools, clock, options = {} }) {
  const threshold = options.rainThresholdMm ?? 2;
  const { lat, lng, startDate, endDate } = watch.target;
  const { source, fetchedAt, timezone, days } = forecastSchema.parse(
    await tools.weather.forecast({ lat, lng }),
  );
  const forecastStart = days[0].date;
  const forecastEnd = days.at(-1).date;
  const expected = eachDate(
    forecastStart,
    toDateString(
      new Date(
        parseDate(forecastStart).getTime() + (days.length - 1) * 86_400_000,
      ),
    ),
  );
  const now = clock();
  const fetched = Date.parse(fetchedAt);
  if (
    fetched > now ||
    now - fetched >= 60 * 60_000 ||
    forecastStart !== dateInTimezone(fetched, timezone) ||
    expected.length !== days.length ||
    days.some((day, index) => day.date !== expected[index])
  )
    throw new Error("Weather forecast has invalid dates or is stale");

  const provenance = { source, fetchedAt, forecastStart, forecastEnd };
  const today = dateInTimezone(now, timezone);
  if (endDate < today) {
    return {
      ...provenance,
      outcome: "expired",
      message: "The watched dates have passed.",
    };
  }
  const covered = days.filter(
    (day) => day.date >= today && day.date >= startDate && day.date <= endDate,
  );
  if (!covered.length) {
    return {
      ...provenance,
      outcome: "waiting",
      message: "Trip dates are beyond the forecast window.",
    };
  }

  const wet = covered.filter((day) => day.precipitationMm > threshold);
  const first = covered[0].date;
  const last = covered.at(-1).date;
  const coverage = first === last ? first : `${first} to ${last}`;
  return {
    ...provenance,
    outcome: wet.length ? "rain" : "clear",
    message: wet.length
      ? `Rain above ${threshold} mm forecast on ${wet.length} of ${covered.length} covered trip days (${coverage}).`
      : `No rain above ${threshold} mm forecast on covered trip dates (${coverage}).`,
    updates: wet.map(({ date, precipitationMm }) => ({
      title: `${watch.label}: rain on ${date}`,
      body: `Open-Meteo forecasts ${precipitationMm} mm of precipitation on ${date}, above your ${threshold} mm alert threshold. Forecasts may change.`,
      data: { ...provenance, date, precipitationMm, thresholdMm: threshold },
      dedupeKey: `${liveAlertPrefix}${watch.id}:${date}`,
    })),
  };
}

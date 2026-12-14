// Provides deterministic date helpers for tool fixtures.
const DAY_MS = 86_400_000;

export function parseDate(value) {
  return new Date(`${value}T00:00:00Z`);
}

export function toDateString(date) {
  return date.toISOString().slice(0, 10);
}

export function eachDate(startDate, endDate) {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  const dates = [];
  for (
    let cursor = start.getTime();
    cursor <= end.getTime();
    cursor += DAY_MS
  ) {
    dates.push(toDateString(new Date(cursor)));
  }
  return dates.length ? dates : [startDate];
}

export function nightsBetween(checkIn, checkOut) {
  const nights = Math.round(
    (parseDate(checkOut).getTime() - parseDate(checkIn).getTime()) / DAY_MS,
  );
  return Math.max(1, nights);
}

export function isoAt(date, time, offset = "+05:30") {
  return new Date(`${date}T${time}:00${offset}`);
}

export function plusMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60_000);
}

export function dateInTimezone(ms, timeZone) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
}

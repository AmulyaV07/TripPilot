export const liveAlertPrefix = "open-meteo-rain:";
export const checkLeaseMs = 2 * 60_000;
export const historyLimit = 30;

export const intervalMs = (watch) =>
  (watch.intervalMinutes ??
    (watch.schedule === "weekly" ? 7 * 24 * 60 : 24 * 60)) * 60_000;

export function nextCheckAt(watch) {
  if (watch.status !== "active" || watch.kind !== "weather-alert") return null;
  const interval = watch.lastError
    ? Math.min(intervalMs(watch), 15 * 60_000)
    : intervalMs(watch);
  const due = watch.lastCheckedAt
    ? new Date(watch.lastCheckedAt).getTime() + interval
    : new Date(watch.createdAt).getTime();
  return new Date(due).toISOString();
}

export function displayStatus(watch) {
  return watch.kind === "weather-alert" ? watch.status : "unsupported";
}

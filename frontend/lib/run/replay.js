// Provides replay frontend utilities.
export const randomDelay = (minimumMs, maximumMs) => {
  const duration =
    Math.floor(Math.random() * (maximumMs - minimumMs + 1)) + minimumMs;
  return new Promise((resolve) => globalThis.setTimeout(resolve, duration));
};
export async function replayRunEvents(
  events,
  emit,
  delay = randomDelay,
  isCancelled = () => false,
) {
  for (const event of events) {
    if (isCancelled()) return;
    await delay(600, 1800);
    if (isCancelled()) return;
    emit(event);
  }
}

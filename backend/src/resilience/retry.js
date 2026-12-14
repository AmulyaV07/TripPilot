// Provides exponential backoff with jitter for retried calls.
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function backoffDelay({
  attempt,
  baseMs = 250,
  maxMs = 4000,
  random = Math.random,
}) {
  const exponential = Math.min(maxMs, baseMs * 2 ** attempt);
  return Math.round(exponential * (0.5 + random() * 0.5));
}

export async function withRetry(
  operation,
  {
    retries = 2,
    baseMs = 250,
    maxMs = 4000,
    random = Math.random,
    sleep = defaultSleep,
    shouldRetry = () => true,
    onRetry,
  } = {},
) {
  let attempt = 0;
  for (;;) {
    try {
      return await operation(attempt);
    } catch (error) {
      if (attempt >= retries || !shouldRetry(error)) throw error;
      const delay = backoffDelay({ attempt, baseMs, maxMs, random });
      onRetry?.(error, attempt + 1, delay);
      await sleep(delay);
      attempt += 1;
    }
  }
}

// Implements a resilient JSON client with timeout, retry, breaker and cache.
import { UpstreamError } from "@trippilot/shared/schemas";
import { createCache } from "./cache.js";
import { createCircuitBreaker } from "./circuit-breaker.js";
import { withRetry } from "./retry.js";

const retryableStatuses = (status) => status >= 500 || status === 429;

function redactUrl(url) {
  return String(url).replace(/(apikey|key|token)=[^&]+/gi, "$1=redacted");
}

export function createResilientClient({
  fetchImpl = globalThis.fetch,
  timeoutMs = 8000,
  retries = 2,
  baseDelayMs = 250,
  maxDelayMs = 4000,
  breaker = createCircuitBreaker(),
  cache = createCache(),
  sleep,
  random,
  logger,
  minIntervalMs = 0,
} = {}) {
  let nextRequestAt = 0;

  async function request(url, headers, validate) {
    if (minIntervalMs) {
      const now = Date.now();
      const startAt = Math.max(now, nextRequestAt);
      nextRequestAt = startAt + minIntervalMs;
      if (startAt > now)
        await new Promise((resolve) => setTimeout(resolve, startAt - now));
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      logger?.debug?.({ url: redactUrl(url) }, "tool request");
      const response = await fetchImpl(url, {
        headers,
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new UpstreamError(`${response.status} from ${redactUrl(url)}`, {
          retryable: retryableStatuses(response.status),
        });
      }
      return validate(await response.json());
    } catch (error) {
      if (error instanceof UpstreamError) throw error;
      if (error?.name === "AbortError") {
        throw new UpstreamError(
          `timed out after ${timeoutMs}ms: ${redactUrl(url)}`,
        );
      }
      throw new UpstreamError(
        `${error?.message ?? "request failed"}: ${redactUrl(url)}`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    breaker,
    cache,
    async getJson(
      url,
      {
        headers = {},
        cacheKey,
        ttlMs,
        onCache,
        validate = (value) => value,
      } = {},
    ) {
      if (cacheKey) {
        const cached = cache.get(cacheKey);
        if (cached !== undefined) {
          logger?.debug?.({ cacheKey }, "tool cache hit");
          onCache?.();
          return cached;
        }
      }
      if (!breaker.allow()) {
        throw new UpstreamError("circuit is open; upstream calls are paused", {
          circuitOpen: true,
        });
      }
      try {
        const json = await withRetry(() => request(url, headers, validate), {
          retries,
          baseMs: baseDelayMs,
          maxMs: maxDelayMs,
          sleep,
          random,
          shouldRetry: (error) =>
            error instanceof UpstreamError && error.retryable,
          onRetry: (error, attempt) =>
            logger?.warn?.({ attempt, message: error.message }, "tool retry"),
        });
        breaker.recordSuccess();
        if (cacheKey) cache.set(cacheKey, json, ttlMs);
        return json;
      } catch (error) {
        breaker.recordFailure();
        throw error;
      }
    },
  };
}

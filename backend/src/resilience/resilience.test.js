// Tests the resilience wrapper: retry, breaker, cache and timeout.
import { describe, expect, it, vi } from "vitest";
import { UpstreamError } from "@trippilot/shared/schemas";
import { createCache } from "./cache.js";
import { createCircuitBreaker } from "./circuit-breaker.js";
import { createResilientClient } from "./http.js";
import { backoffDelay, withRetry } from "./retry.js";

const reply = (body, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
});

describe("retry", () => {
  it("grows the backoff and caps it", () => {
    expect(backoffDelay({ attempt: 0, baseMs: 250, random: () => 0 })).toBe(
      125,
    );
    expect(backoffDelay({ attempt: 0, baseMs: 250, random: () => 1 })).toBe(
      250,
    );
    expect(
      backoffDelay({ attempt: 5, baseMs: 250, maxMs: 4000, random: () => 1 }),
    ).toBe(4000);
  });

  it("retries a failing call and then succeeds", async () => {
    const sleep = vi.fn(async () => {});
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue({ ok: true });

    const result = await withRetry(operation, {
      retries: 2,
      sleep,
      random: () => 0,
    });

    expect(result).toEqual({ ok: true });
    expect(operation).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([125, 250]);
  });

  it("gives up after the retry budget", async () => {
    const operation = vi.fn().mockRejectedValue(new Error("boom"));

    await expect(
      withRetry(operation, {
        retries: 1,
        sleep: async () => {},
        random: () => 0,
      }),
    ).rejects.toThrow("boom");
    expect(operation).toHaveBeenCalledTimes(2);
  });
});

describe("circuit breaker", () => {
  it("moves through open, half-open and closed", () => {
    let clock = 0;
    const breaker = createCircuitBreaker({
      failureThreshold: 2,
      cooldownMs: 100,
      now: () => clock,
    });

    breaker.recordFailure();
    breaker.recordFailure();
    expect(breaker.snapshot().state).toBe("open");
    expect(breaker.allow()).toBe(false);

    clock = 100;
    expect(breaker.allow()).toBe(true);
    expect(breaker.snapshot().state).toBe("half-open");

    breaker.recordSuccess();
    expect(breaker.snapshot().state).toBe("closed");
  });

  it("reopens when the half-open probe fails", () => {
    let clock = 0;
    const breaker = createCircuitBreaker({
      failureThreshold: 1,
      cooldownMs: 50,
      now: () => clock,
    });

    breaker.recordFailure();
    clock = 50;
    breaker.allow();
    breaker.recordFailure();

    expect(breaker.snapshot().state).toBe("open");
  });
});

describe("cache", () => {
  it("expires entries after the TTL", () => {
    let clock = 0;
    const cache = createCache({ ttlMs: 1000, now: () => clock });

    cache.set("a", 1);
    expect(cache.get("a")).toBe(1);
    clock = 999;
    expect(cache.get("a")).toBe(1);
    clock = 1000;
    expect(cache.get("a")).toBeUndefined();
  });
});

describe("resilient client", () => {
  it("reuses a cached response", async () => {
    const fetchImpl = vi.fn(async () => reply({ trains: 2 }));
    const client = createResilientClient({ fetchImpl, sleep: async () => {} });

    await client.getJson("https://x.test/a", { cacheKey: "a" });
    await client.getJson("https://x.test/a", { cacheKey: "a" });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("does not retry a client error", async () => {
    const fetchImpl = vi.fn(async () => reply({}, 404));
    const client = createResilientClient({
      fetchImpl,
      retries: 2,
      sleep: async () => {},
    });

    await expect(
      client.getJson("https://x.test/missing"),
    ).rejects.toBeInstanceOf(UpstreamError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("retries a server error and succeeds", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(reply({}, 503))
      .mockResolvedValueOnce(reply({ ok: true }));
    const client = createResilientClient({
      fetchImpl,
      retries: 1,
      random: () => 0,
      sleep: async () => {},
    });

    await expect(client.getJson("https://x.test/flaky")).resolves.toEqual({
      ok: true,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("opens the breaker so later calls fail fast", async () => {
    const fetchImpl = vi.fn(async () => reply({}, 503));
    const breaker = createCircuitBreaker({
      failureThreshold: 2,
      cooldownMs: 60_000,
    });
    const client = createResilientClient({
      fetchImpl,
      breaker,
      retries: 0,
      sleep: async () => {},
    });

    await expect(client.getJson("https://x.test/a")).rejects.toMatchObject({
      code: "UPSTREAM_FAILURE",
    });
    await expect(client.getJson("https://x.test/b")).rejects.toMatchObject({
      code: "UPSTREAM_FAILURE",
    });

    const calls = fetchImpl.mock.calls.length;
    await expect(client.getJson("https://x.test/c")).rejects.toMatchObject({
      code: "CIRCUIT_OPEN",
    });

    expect(fetchImpl).toHaveBeenCalledTimes(calls);
    expect(breaker.snapshot().state).toBe("open");
  });

  it("times out a slow request", async () => {
    const fetchImpl = (url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => {
          const error = new Error("aborted");
          error.name = "AbortError";
          reject(error);
        });
      });
    const client = createResilientClient({
      fetchImpl,
      timeoutMs: 5,
      retries: 0,
    });

    await expect(client.getJson("https://x.test/slow")).rejects.toThrow(
      /timed out after 5ms/,
    );
  });
});

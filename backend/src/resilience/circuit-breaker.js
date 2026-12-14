// Tracks consecutive failures and opens the circuit after a threshold.
export function createCircuitBreaker({
  failureThreshold = 3,
  cooldownMs = 30_000,
  now = () => Date.now(),
} = {}) {
  let state = "closed";
  let failures = 0;
  let openedAt = 0;

  return {
    allow() {
      if (state === "open" && now() - openedAt >= cooldownMs) {
        state = "half-open";
      }
      return state !== "open";
    },
    recordSuccess() {
      state = "closed";
      failures = 0;
      openedAt = 0;
    },
    recordFailure() {
      if (state === "half-open") {
        state = "open";
        openedAt = now();
        return;
      }
      failures += 1;
      if (failures >= failureThreshold) {
        state = "open";
        openedAt = now();
      }
    },
    snapshot() {
      return { state, failures, openedAt };
    },
  };
}

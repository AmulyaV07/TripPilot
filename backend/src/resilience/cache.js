// Implements a small TTL cache with an injectable clock.
export function createCache({
  ttlMs = 300_000,
  maxEntries = 200,
  now = () => Date.now(),
} = {}) {
  const entries = new Map();
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (entry.expiresAt <= now()) {
        entries.delete(key);
        return undefined;
      }
      return entry.value;
    },
    set(key, value, ttl = ttlMs) {
      if (entries.size >= maxEntries) {
        const oldest = entries.keys().next().value;
        entries.delete(oldest);
      }
      entries.set(key, { value, expiresAt: now() + ttl });
    },
    size() {
      return entries.size;
    },
    clear() {
      entries.clear();
    },
  };
}

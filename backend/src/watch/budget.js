// Caps how many provider calls watch checks may make in one UTC day.
export function createDailyCallBudget({ cap, clock = () => Date.now() }) {
  if (!Number.isInteger(cap) || cap < 1) {
    throw new Error("A watch call budget needs a positive integer cap");
  }
  let day = null;
  let used = 0;

  const today = () => new Date(clock()).toISOString().slice(0, 10);

  return {
    cap,
    consume(count = 1) {
      const current = today();
      if (current !== day) {
        day = current;
        used = 0;
      }
      if (used + count > cap) return false;
      used += count;
      return true;
    },
    snapshot() {
      const current = today();
      return { day: current, used: current === day ? used : 0, cap };
    },
  };
}

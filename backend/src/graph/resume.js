// Rebuilds graph state and the skip ledger from stored stage records.

// Everything before the stage that failed counts as done; degraded work still ran.
export function completedPrefix(records) {
  const prefix = [];
  for (const record of [...records].sort(
    (left, right) => left.seq - right.seq,
  )) {
    if (record.status === "failed") break;
    prefix.push(record);
  }
  return prefix;
}

export function createLedger(skipCounts = {}) {
  const remaining = { ...skipCounts };
  return {
    remaining,
    shouldSkip(stage) {
      const left = remaining[stage] ?? 0;
      if (left <= 0) return false;
      remaining[stage] = left - 1;
      return true;
    },
  };
}

export function ledgerFor(records) {
  const counts = {};
  for (const record of completedPrefix(records)) {
    counts[record.stage] = (counts[record.stage] ?? 0) + 1;
  }
  return createLedger(counts);
}

// The last ok snapshot carries the data the skipped stages would have produced.
export function resumeSeed(records) {
  const prefix = completedPrefix(records);
  const last = prefix.at(-1);
  if (!last?.output) {
    return { data: {}, replanCount: 0, critiqueCount: 0, runBudget: null };
  }
  const output = last.output;
  return {
    data: output.data ?? {},
    replanCount: output.replanCount ?? 0,
    critiqueCount: output.critiqueCount ?? 0,
    runBudget: output.runBudget ?? null,
  };
}

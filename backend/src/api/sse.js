// Publishes run events to any connected SSE client.

export function createEventBus() {
  const listeners = new Map();
  const active = new Map();
  return {
    begin(runId) {
      active.set(runId, []);
    },
    replay(runId) {
      return active.get(runId);
    },
    subscribe(runId, listener) {
      const set = listeners.get(runId) ?? new Set();
      set.add(listener);
      listeners.set(runId, set);
      return () => {
        set.delete(listener);
        if (!set.size) listeners.delete(runId);
      };
    },
    publish(runId, event) {
      if (event.type === "done") active.delete(runId);
      else active.get(runId)?.push(event);
      for (const listener of listeners.get(runId) ?? []) listener(event);
    },
    count(runId) {
      return listeners.get(runId)?.size ?? 0;
    },
  };
}

export function formatSse(event) {
  return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

export function stageEventsFromRecords(records) {
  const events = [];
  for (const record of records) {
    events.push({
      type: "stage.started",
      runId: record.runId,
      stage: record.stage,
    });
    events.push({
      type: "stage.completed",
      runId: record.runId,
      stage: record.stage,
      status: record.status,
      durationMs: record.durationMs,
      summary: record.output?.summary ?? `${record.stage} ${record.status}`,
    });
  }
  return events;
}

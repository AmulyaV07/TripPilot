// The events agent asks the events tool and never pretends a list exists.
import { UpstreamError } from "@trippilot/shared/schemas";

const empty = (note, source = "none") => ({ events: [], source, note });

export function createEventsAgent({ tool }) {
  return {
    async search({ city, from, to }) {
      if (!tool) return empty("Live event listings are unavailable.");
      try {
        return await tool.run({ city, from, to });
      } catch (error) {
        if (error instanceof UpstreamError) {
          return empty("Live event listings are unavailable.");
        }
        throw error;
      }
    },
  };
}

// Checks the shared demo mock keeps answering instead of exhausting its script.
import { describe, expect, it } from "vitest";
import { createMockLlm } from "./mock-llm.js";

const prompt = [
  "Trip: 3 days, 2027-02-01 to 2027-02-03, 1 traveler.",
  "Currency: INR.",
  "Transport:",
  "- id: fl-1 | Akasa QP 1401 | departs 08:00 | 4500 INR per traveler",
  "Stays:",
  "- id: st-1 | Fontainhas heritage house | Panjim | 3200 INR per night | 2 nights",
  "Attractions:",
  "- id: at-1 | Fort Aguada",
  "- id: wx-2027-02-01 | sunny",
  "- id: wx-2027-02-02 | sunny",
  "- id: wx-2027-02-03 | sunny",
].join("\n");

describe("mock llm", () => {
  it("answers every run when one instance serves a demo process", async () => {
    const llm = createMockLlm();
    const first = await llm.complete({ system: "s", prompt });
    const second = await llm.complete({ system: "s", prompt });
    for (const answer of [first, second]) {
      const itinerary = JSON.parse(answer.text);
      expect(itinerary.days).toHaveLength(3);
      expect(itinerary.days[0].items[0].title).toBe("Travel: Akasa QP 1401");
    }
    expect(llm.calls).toHaveLength(2);
  });

  it("still stops at the end of an explicit script", async () => {
    const llm = createMockLlm({ script: [{ kind: "invalid-json" }] });
    await expect(llm.complete({ system: "s", prompt })).resolves.toBeTruthy();
    await expect(llm.complete({ system: "s", prompt })).rejects.toThrow(
      /script exhausted/,
    );
  });
});

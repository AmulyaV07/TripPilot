// Verifies that local model work stays bounded, even when callers overlap.
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createOllamaLlm } from "./ollama-llm.js";

const options = {
  system: 'Return {"days":[1]}.',
  prompt: "One stop.",
  schema: z.object({ days: z.array(z.number()).length(1) }),
  maxTokens: 8000,
};
const reply = () => Response.json({ message: { content: '{"days":[1]}' } });

describe("local Ollama scheduling", () => {
  it("runs one request, queues one and rejects additional requests", async () => {
    const first = Promise.withResolvers();
    const fetchImpl = vi
      .fn()
      .mockImplementationOnce(() => first.promise)
      .mockResolvedValueOnce(reply());
    const llm = createOllamaLlm({ fetchImpl });

    const running = llm.complete(options);
    const queued = llm.complete(options);
    await expect(llm.complete(options)).rejects.toThrow("Ollama is busy");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    first.resolve(reply());
    await expect(running).resolves.toMatchObject({ text: '{"days":[1]}' });
    await expect(queued).resolves.toMatchObject({ text: '{"days":[1]}' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("reports a deadline without retrying and allows the next trip", async () => {
    const fetchImpl = vi
      .fn()
      .mockImplementationOnce(
        (_url, { signal }) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener("abort", () => reject(signal.reason), {
              once: true,
            });
          }),
      )
      .mockResolvedValueOnce(reply());
    const llm = createOllamaLlm({ fetchImpl, timeoutMs: 25 });

    await expect(llm.complete(options)).rejects.toThrow(
      "Ollama exceeded the scheduling deadline",
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await expect(llm.complete(options)).resolves.toMatchObject({
      text: '{"days":[1]}',
    });
  });
});

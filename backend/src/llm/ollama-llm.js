// Runs bounded, structured local inference with one in-flight request per API process.
import { z } from "zod";

export const DEFAULT_OLLAMA_TIMEOUT_MS = 60_000;
const MAX_PENDING = 2; // One running request and one waiting for it.
const CONTEXT_TOKENS = 2048;
const MAX_OUTPUT_TOKENS = 96;
const nanoseconds = z
  .number()
  .nonnegative()
  .transform((value) => Math.round(value / 1_000_000))
  .optional();

const chatResponse = z.object({
  message: z.object({ content: z.string().min(1) }),
  prompt_eval_count: z.number().int().nonnegative().default(0),
  eval_count: z.number().int().nonnegative().default(0),
  load_duration: nanoseconds,
  prompt_eval_duration: nanoseconds,
  eval_duration: nanoseconds,
});

export class OllamaRequestError extends Error {
  name = "OllamaRequestError";
}

export function createOllamaLlm({
  model = "qwen2.5:3b",
  baseUrl = "http://127.0.0.1:11434",
  timeoutMs = DEFAULT_OLLAMA_TIMEOUT_MS,
  fetchImpl = globalThis.fetch,
} = {}) {
  let tail = Promise.resolve();
  let pending = 0;
  const timeoutError = () =>
    new OllamaRequestError("Ollama exceeded the scheduling deadline.");

  async function request(
    { system, prompt, schema, maxTokens, timeoutMs: callTimeout = timeoutMs },
    enqueuedAt,
  ) {
    const queueMs = Math.floor(performance.now() - enqueuedAt);
    const remaining = Math.min(timeoutMs, callTimeout) - queueMs;
    if (remaining <= 0) throw timeoutError();
    const signal = AbortSignal.timeout(remaining);
    try {
      const response = await fetchImpl(new URL("/api/chat", baseUrl), {
        method: "POST",
        signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          keep_alive: "5m",
          format: z.toJSONSchema(schema),
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
          options: {
            temperature: 0,
            num_ctx: CONTEXT_TOKENS,
            num_predict: Math.min(MAX_OUTPUT_TOKENS, maxTokens),
          },
        }),
      });
      if (!response.ok) {
        throw new OllamaRequestError(
          `Ollama returned HTTP ${response.status}.`,
        );
      }
      const result = chatResponse.parse(await response.json());
      const usage = {
        inputTokens: result.prompt_eval_count,
        outputTokens: result.eval_count,
      };
      return {
        text: result.message.content,
        usage,
        timing: {
          requestMs: Math.round(performance.now() - enqueuedAt),
          queueMs,
          loadMs: result.load_duration,
          prefillMs: result.prompt_eval_duration,
          decodeMs: result.eval_duration,
          ...usage,
        },
      };
    } catch (error) {
      if (signal.aborted) throw timeoutError();
      if (error instanceof OllamaRequestError) throw error;
      if (error instanceof z.ZodError || error instanceof SyntaxError) {
        throw new OllamaRequestError("Ollama returned an invalid response.");
      }
      throw new OllamaRequestError("The local Ollama server was unreachable.");
    }
  }

  return {
    id: `Ollama (${model})`,
    provider: "ollama",
    async complete(options) {
      if (
        pending >= MAX_PENDING ||
        (options.waitForSlot === false && pending > 0)
      ) {
        throw new OllamaRequestError("Ollama is busy with other trips.");
      }
      const enqueuedAt = performance.now();
      pending += 1;
      const result = tail
        .then(() => request(options, enqueuedAt))
        .finally(() => {
          pending -= 1;
        });
      tail = result.catch(() => {});
      return result;
    },
  };
}

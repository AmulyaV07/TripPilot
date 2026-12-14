// Live Gemini chat model behind the provider-neutral LLM interface.
import { ChatGoogle } from "@langchain/google";

export function createGoogleLlm({ model, apiKey }) {
  const chat = new ChatGoogle({ model, apiKey, temperature: 0 });
  return {
    id: `google:${model}`,
    async complete({ system, prompt, schema }) {
      const structured = chat.withStructuredOutput(schema, {
        includeRaw: true,
      });
      const result = await structured.invoke([
        { role: "system", content: system },
        { role: "user", content: prompt },
      ]);
      const usage = result.raw?.usage_metadata ?? {};
      return {
        text:
          typeof result.raw?.content === "string"
            ? result.raw.content
            : JSON.stringify(result.parsed),
        parsed: result.parsed,
        usage: {
          inputTokens: usage.input_tokens ?? 0,
          outputTokens: usage.output_tokens ?? 0,
        },
      };
    },
  };
}

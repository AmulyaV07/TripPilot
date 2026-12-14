// Chooses the scripted offline, local Ollama, or legacy Gemini provider.
import { createGoogleLlm } from "./google-llm.js";
import { createOllamaLlm } from "./ollama-llm.js";
import { createMockLlm } from "./mock-llm.js";

export { createMockLlm } from "./mock-llm.js";

export function createLlm({
  provider = "gemini",
  model,
  baseUrl,
  timeoutMs,
  apiKey,
  demoMode = true,
  script,
} = {}) {
  if (demoMode) return createMockLlm({ script });
  if (provider === "ollama")
    return createOllamaLlm({ model, baseUrl, timeoutMs });
  if (!apiKey) return createMockLlm({ script });
  if (provider !== "gemini") {
    throw new Error(`Unsupported LLM_PROVIDER: ${provider}`);
  }
  return createGoogleLlm({ model: model ?? "gemini-2.5-flash", apiKey });
}

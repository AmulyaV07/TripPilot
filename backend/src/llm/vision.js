// Reads a receipt image or PDF into the receipt contract, or a fixture in demo.
import { HumanMessage } from "@langchain/core/messages";
import { receiptExtractionSchema } from "@trippilot/shared/schemas";
import { sampleReceipt } from "../receipts/sample.js";

// Values are never logged or persisted; only the parsed fields leave here.
const instructions =
  "Read the receipt in this file. Return only what is printed on it: the " +
  "provider name, the date, the total amount, its currency and the " +
  "confirmation code. Use null for anything you cannot read. Never invent " +
  "or guess a value.";

export function createMockVision() {
  return {
    mode: "mock",
    async extract() {
      return { ...sampleReceipt };
    },
  };
}

export function createGoogleVision({ apiKey, model }) {
  let client = null;
  return {
    mode: "vision",
    async extract({ buffer, mimetype }) {
      if (!client) {
        const { ChatGoogle } = await import("@langchain/google");
        client = new ChatGoogle({ apiKey, model }).withStructuredOutput(
          receiptExtractionSchema,
          { name: "receipt" },
        );
      }
      const image = `data:${mimetype};base64,${buffer.toString("base64")}`;
      return client.invoke([
        new HumanMessage({
          content: [
            { type: "text", text: instructions },
            { type: "image_url", image_url: { url: image } },
          ],
        }),
      ]);
    },
  };
}

export function createVision({ demoMode, apiKey, model }) {
  return demoMode || !apiKey
    ? createMockVision()
    : createGoogleVision({ apiKey, model });
}

// Provides sse frontend utilities.
import { runStreamEventSchema } from "@trippilot/shared/schemas";
function emitFrame(frame, onEvent) {
  const dataLine = frame.split("\n").find((line) => line.startsWith("data:"));
  if (!dataLine) return;
  onEvent(runStreamEventSchema.parse(JSON.parse(dataLine.slice(5).trim())));
}
export async function consumeRunEventStream(response, onEvent, signal) {
  if (!response.ok || !response.body) {
    throw new Error(`Run stream failed with HTTP ${response.status}`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      if (signal?.aborted) return;
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";
      frames.forEach((frame) => emitFrame(frame, onEvent));
    }
    buffer += decoder.decode();
    if (buffer.trim()) emitFrame(buffer, onEvent);
  } finally {
    if (signal?.aborted) await reader.cancel();
    reader.releaseLock();
  }
}

// Wraps a tool handler so input and output are always schema-parsed.
import { UpstreamError, ValidationError } from "@trippilot/shared/schemas";
import { formatIssues } from "../lib/validation.js";

export function defineTool({ name, inputSchema, outputSchema, handler }) {
  return {
    name,
    inputSchema,
    outputSchema,
    async run(input) {
      const parsedInput = inputSchema.safeParse(input);
      if (!parsedInput.success) {
        throw new ValidationError(
          `${name}: ${formatIssues(parsedInput.error)}`,
        );
      }
      const result = await handler(parsedInput.data);
      const parsedOutput = outputSchema.safeParse(result);
      if (!parsedOutput.success) {
        throw new UpstreamError(
          `${name}: response did not match its contract: ${formatIssues(parsedOutput.error)}`,
        );
      }
      return parsedOutput.data;
    },
  };
}

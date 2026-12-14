// Builds one specialist agent whose boundaries are always schema-parsed.
import { UpstreamError, ValidationError } from "@trippilot/shared/schemas";
import { formatIssues } from "../lib/validation.js";
import { toStageError } from "../lib/stage-error.js";

function failed(error) {
  return { status: "failed", data: null, errors: [toStageError(error)] };
}

export function defineAgent({
  name,
  inputSchema,
  outputSchema,
  critical = false,
  handler,
}) {
  return {
    name,
    critical,
    inputSchema,
    outputSchema,
    async run(input) {
      const parsedInput = inputSchema.safeParse(input);
      if (!parsedInput.success) {
        return failed(
          new ValidationError(`${name}: ${formatIssues(parsedInput.error)}`),
        );
      }
      let result;
      try {
        result = await handler(parsedInput.data);
      } catch (error) {
        return failed(error);
      }
      const parsedOutput = outputSchema.safeParse(result);
      if (!parsedOutput.success) {
        return failed(
          new UpstreamError(
            `${name}: output did not match its contract: ${formatIssues(parsedOutput.error)}`,
          ),
        );
      }
      return { status: "ok", data: parsedOutput.data, errors: [] };
    },
  };
}

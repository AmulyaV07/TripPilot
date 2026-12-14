// Defines shared errors validation contracts.
import { z } from "zod";
export const errorCodeSchema = z.enum([
  "INVALID_REQUEST",
  "UPSTREAM_FAILURE",
  "CIRCUIT_OPEN",
  "GATE_FAILURE",
  "UNKNOWN_ENTITY",
  "AMBIGUOUS_LOCATION",
  "GEOCODING_UNAVAILABLE",
  "BUDGET_EXCEEDED",
  "PLANNER_INVALID_OUTPUT",
  "RUN_LIMIT",
  "CRITIQUES_EXHAUSTED",
]);
export const locationFailureSchema = z.object({
  field: z.enum(["origin", "destination"]),
  choices: z.array(z.string().trim().min(2).max(300)).max(12),
});

export const tripErrorSchema = z.object({
  name: z.enum(["ValidationError", "UpstreamError", "GateFailure"]),
  code: errorCodeSchema,
  message: z.string().min(1),
  retryable: z.boolean().default(false),
  location: locationFailureSchema.optional(),
});
export class ValidationError extends Error {
  code = "INVALID_REQUEST";
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}
export class UpstreamError extends Error {
  code;
  retryable;
  constructor(message, options = {}) {
    super(message);
    this.name = "UpstreamError";
    this.code = options.circuitOpen ? "CIRCUIT_OPEN" : "UPSTREAM_FAILURE";
    this.retryable = options.retryable ?? !options.circuitOpen;
  }
}
export class GateFailure extends Error {
  code;
  constructor(message, options = {}) {
    super(message);
    this.name = "GateFailure";
    this.code = options.code ?? gateCodeFor(options);
    this.location = options.location;
  }
}

function gateCodeFor({ budgetExceeded, unknownEntity }) {
  if (budgetExceeded) return "BUDGET_EXCEEDED";
  return unknownEntity ? "UNKNOWN_ENTITY" : "GATE_FAILURE";
}

// Converts between typed errors and the serialisable stage error shape.
import {
  GateFailure,
  UpstreamError,
  ValidationError,
} from "@trippilot/shared/schemas";

export function toStageError(error) {
  if (error instanceof ValidationError) {
    return {
      name: "ValidationError",
      code: error.code,
      message: error.message,
      retryable: false,
    };
  }
  if (error instanceof GateFailure) {
    return {
      name: "GateFailure",
      code: error.code,
      message: error.message,
      retryable: error.code === "GEOCODING_UNAVAILABLE",
      ...(error.location ? { location: error.location } : {}),
    };
  }
  if (error instanceof UpstreamError) {
    return {
      name: "UpstreamError",
      code: error.code,
      message: error.message,
      retryable: Boolean(error.retryable),
    };
  }
  return {
    name: "UpstreamError",
    code: "UPSTREAM_FAILURE",
    message: error instanceof Error ? error.message : String(error),
    retryable: false,
  };
}

export function fromStageError(stageError) {
  if (stageError.name === "ValidationError") {
    return new ValidationError(stageError.message);
  }
  if (stageError.name === "GateFailure") {
    return new GateFailure(stageError.message, {
      code: stageError.code === "GATE_FAILURE" ? undefined : stageError.code,
      unknownEntity: stageError.code === "UNKNOWN_ENTITY",
      budgetExceeded: stageError.code === "BUDGET_EXCEEDED",
      location: stageError.location,
    });
  }
  return new UpstreamError(stageError.message, {
    circuitOpen: stageError.code === "CIRCUIT_OPEN",
    retryable: Boolean(stageError.retryable),
  });
}

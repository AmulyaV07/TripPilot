// Defines shared stage validation contracts.
import { z } from "zod";
import { tripErrorSchema } from "./errors.js";
export const stageStatusSchema = z.enum(["ok", "degraded", "failed"]);
/** @typedef {"ok" | "degraded" | "failed"} StageStatus */
export function stageResultSchema(dataSchema) {
  return z.object({
    status: stageStatusSchema,
    data: dataSchema,
    errors: z.array(tripErrorSchema),
  });
}
export const emptyStageResultSchema = stageResultSchema(z.null());

/**
 * @template Data
 * @typedef {Object} StageResult
 * @property {StageStatus} status
 * @property {Data} data
 * @property {Array<{name: string, code: string, message: string, retryable: boolean}>} errors
 */

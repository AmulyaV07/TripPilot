// Tests the config test module.
import { describe, expect, it } from "vitest";
import { ConfigValidationError, loadConfig } from "./config.js";
describe("loadConfig", () => {
  it("loads the offline demo defaults", () => {
    const config = loadConfig({ DEMO_MODE: "1" });
    expect(config.DEMO_MODE).toBe(true);
    expect(config.LLM_PROVIDER).toBe("gemini");
  });
  it("fails clearly when live mode has no LLM key", () => {
    expect(() => loadConfig({ DEMO_MODE: "0" })).toThrow(ConfigValidationError);
    expect(() => loadConfig({ DEMO_MODE: "0" })).toThrow(
      "LLM_API_KEY: is required when DEMO_MODE=0",
    );
  });
});

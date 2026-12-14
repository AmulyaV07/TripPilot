// Tests receipt file validation rules.
// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { validateReceiptFile } from "./sharing.js";

describe("receipt validation", () => {
  it("accepts an image under the limit", () => {
    const file = { type: "image/png", size: 1024, name: "r.png" };
    expect(validateReceiptFile(file).ok).toBe(true);
  });
  it("rejects a wrong type", () => {
    const file = {
      type: "application/x-msdownload",
      size: 1024,
      name: "bad.exe",
    };
    const result = validateReceiptFile(file);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not supported/i);
  });
  it("rejects a file over 5 MB", () => {
    const file = { type: "image/png", size: 6 * 1024 * 1024, name: "big.png" };
    const result = validateReceiptFile(file);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/5 MB/i);
  });
});

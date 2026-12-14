// Tests the shared auth form validation contracts.
import { describe, expect, it } from "vitest";
import {
  emailContinueSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
} from "./auth.js";

describe("auth form schemas", () => {
  it("rejects an invalid modal email and normalizes a valid one", () => {
    expect(
      emailContinueSchema.safeParse({ email: "not-an-email" }).success,
    ).toBe(false);
    expect(
      emailContinueSchema.parse({ email: "  USER@example.com " }).email,
    ).toBe("user@example.com");
  });

  it("requires a valid email and password for login", () => {
    expect(
      loginSchema.safeParse({ email: "bad", password: "short" }).success,
    ).toBe(false);
  });

  it("requires a name, strong-enough password, and accepted terms for signup", () => {
    const result = signupSchema.safeParse({
      name: "",
      email: "new@example.com",
      password: "short",
      termsAccepted: false,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(
        expect.arrayContaining(["name", "password", "termsAccepted"]),
      );
    }
  });

  it("rejects invalid email on forgot-password", () => {
    expect(forgotPasswordSchema.safeParse({ email: "bad" }).success).toBe(
      false,
    );
  });

  it("requires a token and matching passwords on reset-password", () => {
    expect(
      resetPasswordSchema.safeParse({
        token: "",
        password: "long-password",
        confirmPassword: "different-password",
      }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        token: "demo-token",
        password: "long-password",
        confirmPassword: "different-password",
      }).success,
    ).toBe(false);
  });

  it("requires a valid email to resend verification", () => {
    expect(verifyEmailSchema.safeParse({ email: "bad" }).success).toBe(false);
  });
});

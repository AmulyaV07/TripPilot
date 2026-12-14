// Defines shared validation contracts for the mock-first auth screens.
import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128);

export const emailContinueSchema = z.object({ email: emailSchema });
export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: emailSchema,
  password: passwordSchema,
  termsAccepted: z
    .boolean()
    .refine(Boolean, "Please accept the terms to continue."),
});
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "This reset link is missing its token."),
    // Optional: the demo reset link names its account, a generic link does not.
    email: emailSchema.optional(),
    password: passwordSchema,
    confirmPassword: z.string().min(8, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
export const verifyEmailSchema = z.object({ email: emailSchema });
export const authSessionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: emailSchema,
  createdAt: z.iso.datetime({ offset: true }),
});

/** @typedef {import("zod").infer<typeof authSessionSchema>} AuthSession */

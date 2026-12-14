// Renders forgot, reset, and email verification forms with mock outcomes.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, MailCheck, RefreshCw, ShieldCheck } from "lucide-react";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@trippilot/shared/schemas";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { AuthField, AuthFormError, AuthFormSuccess } from "./auth-ui.jsx";
import { Button } from "../ui/button";

export function ForgotPasswordForm() {
  const { requestPasswordReset } = useAuth();
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), mode: "onBlur" });

  const submit = async (values) => {
    setFormError("");
    try {
      await requestPasswordReset(values);
      setSuccess(true);
    } catch (error) {
      setFormError(error.message || "The reset request failed. Try again.");
    }
  };

  if (success) {
    return (
      <AuthFormSuccess title="Demo request complete">
        No reset email was sent.
      </AuthFormSuccess>
    );
  }
  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit(submit)}>
      <AuthField
        autoComplete="email"
        error={errors.email}
        id="forgot-email"
        label="Email address"
        placeholder="you@example.com"
        type="email"
        {...register("email")}
      />
      <AuthFormError>{formError}</AuthFormError>
      <Button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? <LoaderCircle className="auth-spinner" /> : null}
        {isSubmitting ? "Submitting…" : "Submit reset request"}
        {!isSubmitting ? <MailCheck aria-hidden="true" size={16} /> : null}
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const { resetPassword } = useAuth();
  const { search } = useLocation();
  const token = new URLSearchParams(search).get("token") ?? "";
  const email = new URLSearchParams(search).get("email") ?? "";
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, email, password: "", confirmPassword: "" },
    mode: "onBlur",
  });

  const submit = async (values) => {
    setFormError("");
    try {
      await resetPassword(values);
      setSuccess(true);
    } catch (error) {
      setFormError(error.message || "We couldn't reset your password.");
    }
  };

  if (success) {
    return (
      <AuthFormSuccess title="Password updated">
        Your password has been changed. Sign in with the new one.
      </AuthFormSuccess>
    );
  }
  if (!token) {
    return (
      <div className="auth-invalid-link">
        <AuthFormError>This reset link is missing its token.</AuthFormError>
        <Link to="/forgot-password">Request a new reset link</Link>
      </div>
    );
  }
  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit(submit)}>
      <input type="hidden" {...register("token")} />
      <input type="hidden" {...register("email")} />
      <AuthField
        autoComplete="new-password"
        error={errors.password}
        id="reset-password"
        label="New password"
        type="password"
        {...register("password")}
      />
      <AuthField
        autoComplete="new-password"
        error={errors.confirmPassword}
        id="reset-confirm-password"
        label="Confirm new password"
        type="password"
        {...register("confirmPassword")}
      />
      <AuthFormError>{formError}</AuthFormError>
      <Button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? <LoaderCircle className="auth-spinner" /> : null}
        {isSubmitting ? "Updating password…" : "Update password"}
        {!isSubmitting ? <ShieldCheck aria-hidden="true" size={16} /> : null}
      </Button>
    </form>
  );
}

export function VerifyEmailForm() {
  const { resendVerification } = useAuth();
  const { search } = useLocation();
  const initialEmail = new URLSearchParams(search).get("email") ?? "";
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { email: initialEmail },
    mode: "onBlur",
  });

  useEffect(() => {
    if (!cooldown) return undefined;
    const timer = window.setTimeout(
      () => setCooldown((current) => current - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const submit = async (values) => {
    setFormError("");
    try {
      await resendVerification(values);
      setSuccess(true);
      setCooldown(60);
    } catch (error) {
      setFormError(
        error.message || "The verification request failed. Try again.",
      );
    }
  };

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit(submit)}>
      {success ? (
        <AuthFormSuccess title="Demo request complete">
          No verification email was sent.
        </AuthFormSuccess>
      ) : null}
      <AuthField
        autoComplete="email"
        error={errors.email}
        id="verify-email-address"
        label="Email address"
        placeholder="you@example.com"
        type="email"
        {...register("email")}
      />
      <AuthFormError>{formError}</AuthFormError>
      <Button
        className="auth-submit"
        disabled={isSubmitting || cooldown > 0}
        type="submit"
      >
        {isSubmitting ? <LoaderCircle className="auth-spinner" /> : null}
        {isSubmitting
          ? "Submitting…"
          : cooldown > 0
            ? `Try again in ${cooldown}s`
            : "Submit verification request"}
        {!isSubmitting && cooldown === 0 ? (
          <RefreshCw aria-hidden="true" size={16} />
        ) : null}
      </Button>
    </form>
  );
}

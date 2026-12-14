// Renders the mock account creation form and password strength hint.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, UserRoundPlus } from "lucide-react";
import { signupSchema } from "@trippilot/shared/schemas";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { authRouteHref, safeReturnPath } from "../../lib/auth/redirects.js";
import { AuthField, AuthFormError } from "./auth-ui.jsx";
import { Button } from "../ui/button";

export function passwordStrength(password = "") {
  const checks = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  return {
    score,
    label: ["Add a password", "Getting started", "Fair", "Good", "Strong"][
      score
    ],
  };
}

export function SignupForm() {
  const { signUp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [formError, setFormError] = useState("");
  const prefilledEmail =
    new URLSearchParams(location.search).get("email") ?? "";
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: prefilledEmail, password: "" },
    mode: "onBlur",
  });
  const strength = passwordStrength(watch("password"));

  const submit = async (values) => {
    setFormError("");
    try {
      await signUp(values);
      navigate(safeReturnPath(location.search), { replace: true });
    } catch (error) {
      setFormError(
        error.message || "We couldn't create your account. Try again.",
      );
    }
  };

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit(submit)}>
      <AuthField
        autoComplete="name"
        error={errors.name}
        id="signup-name"
        label="Full name"
        placeholder="Your name"
        {...register("name")}
      />
      <AuthField
        autoComplete="email"
        error={errors.email}
        id="signup-email"
        label="Email address"
        placeholder="you@example.com"
        type="email"
        {...register("email")}
      />
      <div className="auth-password-field">
        <AuthField
          autoComplete="new-password"
          error={errors.password}
          id="signup-password"
          label="Password"
          type="password"
          {...register("password")}
        />
        <div
          aria-label={`Password strength: ${strength.label}`}
          className="auth-strength"
          role="meter"
          aria-valuemin="0"
          aria-valuemax="4"
          aria-valuenow={strength.score}
        >
          {[1, 2, 3, 4].map((step) => (
            <span
              className={step <= strength.score ? "is-filled" : ""}
              key={step}
            />
          ))}
          <small>{strength.label}</small>
        </div>
      </div>
      <label className="auth-terms">
        <input
          aria-describedby={
            errors.termsAccepted ? "signup-terms-error" : undefined
          }
          aria-invalid={Boolean(errors.termsAccepted)}
          id="signup-terms"
          type="checkbox"
          {...register("termsAccepted")}
        />
        <span>
          I agree to the <Link to="/terms">Terms</Link> and{" "}
          <Link to="/privacy">Privacy Policy</Link>.
        </span>
      </label>
      {errors.termsAccepted ? (
        <p className="auth-field-error" id="signup-terms-error" role="alert">
          {errors.termsAccepted.message}
        </p>
      ) : null}
      <AuthFormError>{formError}</AuthFormError>
      <Button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? <LoaderCircle className="auth-spinner" /> : null}
        {isSubmitting ? "Creating account…" : "Create account"}
        {!isSubmitting ? <UserRoundPlus aria-hidden="true" size={16} /> : null}
      </Button>
      <p className="auth-demo-note">
        Demo mode keeps this account in this browser only. Clearing site data
        removes it.
      </p>
      <Link
        className="auth-secondary-link"
        to={authRouteHref("/login", location.search)}
      >
        Already have an account? Sign in
      </Link>
    </form>
  );
}

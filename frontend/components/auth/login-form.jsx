// Renders the full-page email and password login form.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, LogIn } from "lucide-react";
import { loginSchema } from "@trippilot/shared/schemas";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { authRouteHref, safeReturnPath } from "../../lib/auth/redirects.js";
import { AuthField, AuthFormError } from "./auth-ui.jsx";
import { Button } from "../ui/button";

export function LoginForm() {
  const { signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [formError, setFormError] = useState("");
  const prefilledEmail =
    new URLSearchParams(location.search).get("email") ?? "";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: prefilledEmail, password: "" },
    mode: "onBlur",
  });

  const submit = async (values) => {
    setFormError("");
    try {
      await signIn(values);
      navigate(safeReturnPath(location.search), { replace: true });
    } catch (error) {
      setFormError(error.message || "We couldn't sign you in. Try again.");
    }
  };

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit(submit)}>
      <AuthField
        autoComplete="email"
        error={errors.email}
        id="login-email"
        label="Email address"
        placeholder="you@example.com"
        type="email"
        {...register("email")}
      />
      <AuthField
        autoComplete="current-password"
        error={errors.password}
        id="login-password"
        label="Password"
        type="password"
        {...register("password")}
      />
      <div className="auth-inline-link">
        <Link to={authRouteHref("/forgot-password", location.search)}>
          Forgot password?
        </Link>
      </div>
      <AuthFormError>{formError}</AuthFormError>
      <Button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? <LoaderCircle className="auth-spinner" /> : null}
        {isSubmitting ? "Signing in…" : "Sign in"}
        {!isSubmitting ? <LogIn aria-hidden="true" size={16} /> : null}
      </Button>
    </form>
  );
}

// Renders the email-only first step used by the landing-page modal.
// It never starts a session: it sends you to sign in or to create an account.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { emailContinueSchema } from "@trippilot/shared/schemas";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { AuthField, AuthFormError } from "./auth-ui.jsx";
import { Button } from "../ui/button";
import { BrandMark } from "../ui/brand-mark.jsx";

export function EmailContinueForm({ returnTo }) {
  const { accountFor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState("");
  const next = returnTo ?? new URLSearchParams(location.search).get("next");
  const signupQuery = next ? `?${new URLSearchParams({ next })}` : "";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(emailContinueSchema), mode: "onBlur" });

  const submit = async (values) => {
    setFormError("");
    try {
      const { email, exists } = await accountFor(values);
      const query = new URLSearchParams({ email });
      if (next) query.set("next", next);
      navigate(`${exists ? "/login" : "/signup"}?${query.toString()}`, {
        replace: true,
      });
    } catch (error) {
      setFormError(error.message || "We couldn't continue. Try again.");
    }
  };

  return (
    <form
      className="auth-form auth-modal-form"
      noValidate
      onSubmit={handleSubmit(submit)}
    >
      <BrandMark className="auth-modal-mark" />
      <AuthField
        autoComplete="email"
        error={errors.email}
        id="modal-email"
        label="Email address"
        placeholder="you@example.com"
        type="email"
        {...register("email")}
      />
      <AuthFormError>{formError}</AuthFormError>
      <Button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? <LoaderCircle className="auth-spinner" /> : null}
        {isSubmitting ? "Checking…" : "Continue"}
        {!isSubmitting ? <ArrowRight aria-hidden="true" size={16} /> : null}
      </Button>
      <p className="auth-modal-switch">
        New to TripPilot?{" "}
        <Link to={`/signup${signupQuery}`}>Create an account</Link>
      </p>
    </form>
  );
}

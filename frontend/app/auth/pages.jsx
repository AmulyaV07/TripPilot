// Composes the five public authentication route screens.
import { Link, useLocation } from "react-router-dom";
import { AuthPageShell } from "../../components/auth/auth-ui.jsx";
import {
  ForgotPasswordForm,
  ResetPasswordForm,
  VerifyEmailForm,
} from "../../components/auth/password-action-forms.jsx";
import { LoginForm } from "../../components/auth/login-form.jsx";
import { SignupForm } from "../../components/auth/signup-form.jsx";
import { authRouteHref } from "../../lib/auth/redirects.js";

export function LoginPage() {
  const location = useLocation();
  return (
    <AuthPageShell
      description="Sign in with the demo account you created in this browser."
      footer={
        <>
          New to TripPilot?{" "}
          <Link to={authRouteHref("/signup", location.search)}>
            Create an account
          </Link>
        </>
      }
      title="Sign in"
    >
      <LoginForm />
    </AuthPageShell>
  );
}

export function SignupPage() {
  return (
    <AuthPageShell
      description="Use a sample email and a password you don’t use elsewhere. This account works only in this browser."
      title="Create a demo account"
    >
      <SignupForm />
    </AuthPageShell>
  );
}

export function ForgotPasswordPage() {
  return (
    <AuthPageShell
      description="Try the password reset form. The demo does not send email."
      footer={<Link to="/login">Back to sign in</Link>}
      title="Reset your password"
    >
      <ForgotPasswordForm />
    </AuthPageShell>
  );
}

export function ResetPasswordPage() {
  return (
    <AuthPageShell
      description="Set a new password for the demo account in this browser."
      footer={<Link to="/login">Back to sign in</Link>}
      title="Choose a new password"
    >
      <ResetPasswordForm />
    </AuthPageShell>
  );
}

export function VerifyEmailPage() {
  return (
    <AuthPageShell
      description="Try the email verification form. The demo does not send email."
      footer={<Link to="/login">Back to sign in</Link>}
      title="Verify your email"
    >
      <VerifyEmailForm />
    </AuthPageShell>
  );
}

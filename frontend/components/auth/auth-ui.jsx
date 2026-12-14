// Provides shared layout and accessible messages for auth screens.
import { forwardRef } from "react";
import Link from "../../lib/link.jsx";
import { BrandMark } from "../ui/brand-mark.jsx";
import { Input } from "../ui/input";

export function AuthPageShell({ title, description, children, footer }) {
  return (
    <main className="auth-page theme-light">
      <section aria-labelledby="auth-title" className="auth-card">
        <Link aria-label="TripPilot home" className="auth-brand" href="/">
          <BrandMark />
          <span>TripPilot</span>
        </Link>
        <header className="auth-heading">
          <h1 className="display-font" id="auth-title">
            {title}
          </h1>
          <p>{description}</p>
        </header>
        {children}
        {footer ? <footer className="auth-footer">{footer}</footer> : null}
      </section>
    </main>
  );
}

export const AuthField = forwardRef(function AuthField(
  { id, label, error, ...inputProps },
  ref,
) {
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <Input
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        id={id}
        ref={ref}
        {...inputProps}
      />
      {error ? (
        <span className="auth-field-error" id={`${id}-error`} role="alert">
          {error.message}
        </span>
      ) : null}
    </div>
  );
});

export function AuthFormError({ children }) {
  return children ? (
    <p className="auth-form-error" role="alert">
      {children}
    </p>
  ) : null;
}

export function AuthFormSuccess({ title, children }) {
  return (
    <div className="auth-form-success" role="status">
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

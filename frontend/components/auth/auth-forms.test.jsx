// Tests auth form validation and credential checks through the real components.
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../lib/auth/auth-context.jsx";
import { mockAuthProvider } from "../../lib/auth/mock-provider.js";
import { registerAccount } from "../../lib/auth/demo-accounts.js";
import { EmailContinueForm } from "./email-continue-form.jsx";
import { LoginForm } from "./login-form.jsx";
import {
  ForgotPasswordForm,
  ResetPasswordForm,
  VerifyEmailForm,
} from "./password-action-forms.jsx";
import { SignupForm } from "./signup-form.jsx";

function renderAuthForm(form, route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>{form}</AuthProvider>
    </MemoryRouter>,
  );
}

function renderWithDestinations(route, element) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={element} />
          <Route path="/login" element={<p>Password step</p>} />
          <Route path="/signup" element={<p>Create account step</p>} />
          <Route path="/app" element={<p>Workspace</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(async () => {
  cleanup();
  await mockAuthProvider.signOut();
  window.localStorage.removeItem("trippilot.accounts.v1");
});

describe("auth form validation", () => {
  it("rejects an invalid email in the login modal", async () => {
    const user = userEvent.setup();
    renderAuthForm(<EmailContinueForm />);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
  });

  it("routes an email to its next step through a replacement provider", async () => {
    const user = userEvent.setup();
    const replacement = {
      ...mockAuthProvider,
      getSession: () => null,
      accountFor: async ({ email }) => ({ email, exists: true }),
    };
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider implementation={replacement}>
          <Routes>
            <Route path="/" element={<EmailContinueForm />} />
            <Route path="/login" element={<p>Password step</p>} />
            <Route path="/signup" element={<p>Create account step</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Email address"), "swap@example.com");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Password step")).toBeTruthy();
  });

  it("never signs in from the modal without a password step", async () => {
    const user = userEvent.setup();
    renderWithDestinations("/", <EmailContinueForm />);
    await user.type(
      screen.getByLabelText("Email address"),
      "unknown@demo.test",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Create account step")).toBeTruthy();
    expect(screen.queryByText("Workspace")).toBeNull();
  });

  it("sends a known email to the password step", async () => {
    registerAccount({
      name: "Known",
      email: "known@demo.test",
      password: "trippilot123",
    });
    const user = userEvent.setup();
    renderWithDestinations("/", <EmailContinueForm />);
    await user.type(screen.getByLabelText("Email address"), "known@demo.test");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Password step")).toBeTruthy();
  });

  it("rejects an unknown email at sign-in", async () => {
    const user = userEvent.setup();
    renderAuthForm(<LoginForm />);
    await user.type(screen.getByLabelText("Email address"), "nobody@demo.test");
    await user.type(screen.getByLabelText("Password"), "trippilot123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(
      await screen.findByText(/couldn't find an account for that email/i),
    ).toBeTruthy();
  });

  it("rejects a wrong password for a registered account", async () => {
    registerAccount({
      name: "Known",
      email: "known@demo.test",
      password: "trippilot123",
    });
    const user = userEvent.setup();
    renderAuthForm(<LoginForm />);
    await user.type(screen.getByLabelText("Email address"), "known@demo.test");
    await user.type(screen.getByLabelText("Password"), "not-the-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(
      await screen.findByText(/password doesn't match this email/i),
    ).toBeTruthy();
  });

  it("signs in with the registered password", async () => {
    registerAccount({
      name: "Known",
      email: "known@demo.test",
      password: "trippilot123",
    });
    const user = userEvent.setup();
    renderWithDestinations("/", <LoginForm />);
    await user.type(screen.getByLabelText("Email address"), "known@demo.test");
    await user.type(screen.getByLabelText("Password"), "trippilot123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText("Workspace")).toBeTruthy();
  });

  it("refuses a second account for the same email", async () => {
    registerAccount({
      name: "Known",
      email: "known@demo.test",
      password: "trippilot123",
    });
    const user = userEvent.setup();
    renderAuthForm(<SignupForm />);
    await user.type(screen.getByLabelText("Full name"), "Copy Cat");
    await user.type(screen.getByLabelText("Email address"), "known@demo.test");
    await user.type(screen.getByLabelText("Password"), "trippilot123");
    await user.click(screen.getByLabelText(/i agree to the/i));
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(
      await screen.findByText(/already exists for that email/i),
    ).toBeTruthy();
  });

  it("changes the password so the old one stops working", async () => {
    registerAccount({
      name: "Known",
      email: "known@demo.test",
      password: "trippilot123",
    });
    await mockAuthProvider.resetPassword({
      token: "demo-token",
      email: "known@demo.test",
      password: "new-password-9",
      confirmPassword: "new-password-9",
    });
    await expect(
      mockAuthProvider.signIn({
        email: "known@demo.test",
        password: "trippilot123",
      }),
    ).rejects.toThrow(/password doesn't match/i);
    await expect(
      mockAuthProvider.signIn({
        email: "known@demo.test",
        password: "new-password-9",
      }),
    ).resolves.toMatchObject({ email: "known@demo.test" });
  });

  it("rejects empty login credentials", async () => {
    const user = userEvent.setup();
    renderAuthForm(<LoginForm />);
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThanOrEqual(
      2,
    );
  });

  it("rejects missing signup details and terms acceptance", async () => {
    const user = userEvent.setup();
    renderAuthForm(<SignupForm />);
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThanOrEqual(
      4,
    );
  });

  it("rejects an invalid forgot-password email", async () => {
    const user = userEvent.setup();
    renderAuthForm(<ForgotPasswordForm />);
    await user.click(
      screen.getByRole("button", { name: "Submit reset request" }),
    );
    expect(await screen.findByRole("alert")).toBeTruthy();
  });

  it("rejects missing or mismatched reset-password details", async () => {
    const user = userEvent.setup();
    renderAuthForm(<ResetPasswordForm />, "/reset-password?token=demo-token");
    await user.click(screen.getByRole("button", { name: /update password/i }));
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThanOrEqual(
      2,
    );
  });

  it("rejects an invalid verify-email address", async () => {
    const user = userEvent.setup();
    renderAuthForm(<VerifyEmailForm />);
    await user.click(
      screen.getByRole("button", { name: "Submit verification request" }),
    );
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});

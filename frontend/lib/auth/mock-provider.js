// Supplies deterministic cookie-backed auth behavior for the frontend demo.
import {
  authSessionSchema,
  emailContinueSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
} from "@trippilot/shared/schemas";
import {
  accountToSession,
  emailExists,
  findAccount,
  registerAccount,
  setAccountPassword,
  verifyAccount,
} from "./demo-accounts.js";

const SESSION_COOKIE = "trippilot_demo_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

export class AuthError extends Error {
  constructor(message, code = "AUTH_FAILED") {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

function getCookie(name) {
  if (typeof document === "undefined") return null;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`));
  return cookie ? cookie.slice(name.length + 1) : null;
}

function writeSessionCookie(session) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(JSON.stringify(session))}; Max-Age=${SESSION_SECONDS}; Path=/; SameSite=Lax${secure}`;
}

function clearSessionCookie() {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
}

function readSession() {
  const value = getCookie(SESSION_COOKIE);
  if (!value) return null;
  try {
    const session = authSessionSchema.parse(
      JSON.parse(decodeURIComponent(value)),
    );
    // A session is only valid while its demo account exists in this browser.
    if (!findAccount(session.email)) {
      clearSessionCookie();
      return null;
    }
    return session;
  } catch {
    clearSessionCookie();
    return null;
  }
}

function makeSession(account) {
  const session = accountToSession(account);
  writeSessionCookie(session);
  return session;
}

function rejectDemoFailure(email) {
  if (email === "error@demo.test") {
    throw new AuthError("We couldn't verify those details. Please try again.");
  }
}

/** @type {import("./provider.js").AuthProvider} */
export const mockAuthProvider = {
  getSession: readSession,

  async signIn(values) {
    const input = loginSchema.parse(values);
    rejectDemoFailure(input.email);
    const account = verifyAccount(input);
    if (account) return makeSession(account);
    throw emailExists(input.email)
      ? new AuthError(
          "That password doesn't match this email. Try again.",
          "BAD_PASSWORD",
        )
      : new AuthError(
          "We couldn't find an account for that email. Create one first.",
          "NO_ACCOUNT",
        );
  },

  // Used by the landing modal: it routes to sign-in or sign-up, never signs in.
  async accountFor(values) {
    const input = emailContinueSchema.parse(values);
    rejectDemoFailure(input.email);
    return { email: input.email, exists: emailExists(input.email) };
  },

  async signUp(values) {
    const input = signupSchema.parse(values);
    rejectDemoFailure(input.email);
    const account = registerAccount(input);
    if (!account) {
      throw new AuthError(
        "An account already exists for that email. Sign in instead.",
        "EMAIL_TAKEN",
      );
    }
    return makeSession(account);
  },

  async requestPasswordReset(values) {
    const input = forgotPasswordSchema.parse(values);
    rejectDemoFailure(input.email);
    // Always accepted: the response must not reveal whether an account exists.
    return { accepted: true };
  },

  async resetPassword(values) {
    const input = resetPasswordSchema.parse(values);
    if (input.token.toLowerCase().startsWith("expired")) {
      throw new AuthError(
        "This reset link has expired. Request a new one.",
        "TOKEN_EXPIRED",
      );
    }
    if (input.email) {
      if (!setAccountPassword(input)) {
        throw new AuthError(
          "We couldn't find an account for that email. Create one first.",
          "NO_ACCOUNT",
        );
      }
    }
    return { updated: true };
  },

  async resendVerification(values) {
    const input = verifyEmailSchema.parse(values);
    rejectDemoFailure(input.email);
    return { accepted: true };
  },

  async changePassword({ currentPassword, newPassword }) {
    const session = readSession();
    if (!session) throw new AuthError("Sign in again to change your password.");
    if (!verifyAccount({ email: session.email, password: currentPassword })) {
      throw new AuthError("The current password is incorrect.");
    }
    const password = loginSchema.shape.password.parse(newPassword);
    setAccountPassword({ email: session.email, password });
  },

  async signOut() {
    clearSessionCookie();
  },
};

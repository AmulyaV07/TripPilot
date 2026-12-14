// Exposes the selected auth provider to frontend components and route guards.
import { createContext, useContext, useMemo, useState } from "react";
import { mockAuthProvider } from "./mock-provider.js";

const AuthContext = createContext(null);

export function AuthProvider({ children, implementation = mockAuthProvider }) {
  const [session, setSession] = useState(() => implementation.getSession());
  const value = useMemo(
    () => ({
      session,
      isAuthenticated: Boolean(session),
      signIn: async (values) => {
        const nextSession = await implementation.signIn(values);
        setSession(nextSession);
        return nextSession;
      },
      accountFor: (values) => implementation.accountFor(values),
      signUp: async (values) => {
        const nextSession = await implementation.signUp(values);
        setSession(nextSession);
        return nextSession;
      },
      requestPasswordReset: (values) =>
        implementation.requestPasswordReset(values),
      resetPassword: (values) => implementation.resetPassword(values),
      changePassword: (values) => implementation.changePassword(values),
      resendVerification: (values) => implementation.resendVerification(values),
      signOut: async () => {
        await implementation.signOut();
        setSession(null);
      },
    }),
    [implementation, session],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("Auth actions need AuthProvider");
  return context;
}

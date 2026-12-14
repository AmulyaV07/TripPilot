"use client";
// Shares the login and assistant modal across landing-page buttons.
import { createContext, useContext, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthModal } from "../auth/auth-modal.jsx";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { plannerPath } from "../../lib/auth/redirects.js";
const LoginContext = createContext(null);
export function useLandingLogin() {
  const context = useContext(LoginContext);
  if (!context)
    throw new Error("Landing login actions need LandingLoginProvider");
  return context;
}
export function LandingLoginProvider({ children }) {
  const [mode, setMode] = useState(null);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const value = useMemo(
    () => ({
      openLogin: () => setMode("login"),
      openAssistant: () => {
        if (isAuthenticated) navigate(plannerPath);
        else setMode("assistant");
      },
    }),
    [isAuthenticated, navigate],
  );
  return (
    <LoginContext.Provider value={value}>
      {children}
      <AuthModal
        intent={mode}
        open={mode !== null}
        onOpenChange={(open) => !open && setMode(null)}
      />
    </LoginContext.Provider>
  );
}

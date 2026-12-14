// Redirects visitors according to the active mock or live auth provider.
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import {
  landingRedirectFor,
  safeReturnPath,
} from "../../lib/auth/redirects.js";

export function ProtectedRoute({ children, guestOnly = false }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (guestOnly && isAuthenticated) {
    return <Navigate replace to={safeReturnPath(location.search)} />;
  }
  if (!guestOnly && !isAuthenticated) {
    return <Navigate replace to={landingRedirectFor(location)} />;
  }
  return children;
}

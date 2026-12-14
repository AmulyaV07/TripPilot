// Keeps post-auth return paths inside the TripPilot site.
export const plannerPath = "/app/plan";

export function safeReturnPath(search) {
  const next = new URLSearchParams(search).get("next");
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\") ||
    /^\/(login|signup|forgot-password|reset-password|verify-email)(\/|\?|$)/.test(
      next,
    )
  ) {
    return "/app";
  }
  return next;
}

export function landingRedirectFor(location) {
  const attempted = `${location.pathname}${location.search}${location.hash}`;
  return `/login?next=${encodeURIComponent(attempted)}`;
}

export function authRouteHref(path, search) {
  const next = new URLSearchParams(search).get("next");
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

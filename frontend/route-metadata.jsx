// Configures the TripPilot route metadata module.
// Keeps page titles and descriptions in sync with the current route.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const routeMeta = {
  "/": {
    title: "TripPilot — Travel planner",
    description:
      "Build a day-by-day itinerary, save places, and estimate trip costs.",
  },
  "/get-app": {
    title: "Try TripPilot",
    description: "Use the TripPilot demo in your browser.",
  },
  "/about": {
    title: "About TripPilot",
    description:
      "Learn what TripPilot is and how its travel plans are checked.",
  },
  "/help": {
    title: "Help center · TripPilot",
    description: "Find answers to common TripPilot questions.",
  },
  "/contact": {
    title: "Contact TripPilot",
    description: "Contact options for the TripPilot demo.",
  },
  "/privacy": {
    title: "Privacy notice · TripPilot",
    description:
      "What TripPilot stores, what stays in your browser, and the data controls you have.",
  },
  "/terms": {
    title: "Terms of use · TripPilot",
    description:
      "How TripPilot works, and why every price is an estimate rather than a quote.",
  },
  "/login": {
    title: "Sign in · TripPilot",
    description: "Sign in to continue planning with TripPilot.",
  },
  "/signup": {
    title: "Create an account · TripPilot",
    description: "Create a browser-only TripPilot demo account.",
  },
  "/forgot-password": {
    title: "Reset your password · TripPilot",
    description: "Try the password reset form without sending an email.",
  },
  "/reset-password": {
    title: "Choose a new password · TripPilot",
    description: "Set a new password for your TripPilot account.",
  },
  "/verify-email": {
    title: "Verify your email · TripPilot",
    description: "Try the verification form without sending an email.",
  },
  "/app": {
    title: "TripPilot · Your trips",
    description: "Plan and organize your next trip with TripPilot.",
  },
  "/trust": {
    title: "Sources and estimates · TripPilot",
    description: "See how TripPilot checks places and estimates costs.",
  },
  "/dev/run": {
    title: "TripPilot run demo",
    description: "Explore deterministic trip planning scenarios.",
  },
};

export function RouteMetadata({ title, description }) {
  const { pathname } = useLocation();
  const page = routeMeta[pathname];
  useEffect(() => {
    const metadata =
      title && description
        ? { title, description }
        : (page ?? {
            title: "Page not found · TripPilot",
            description: "This TripPilot page could not be found.",
          });
    document.title = metadata.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    descriptionMeta?.setAttribute("content", metadata.description);
  }, [description, page, title]);
  return null;
}

// Configures the TripPilot router: public pages, auth, and the agent-backed workspace.
import { lazy, Suspense } from "react";
import { Navigate, createBrowserRouter } from "react-router-dom";
import AboutPage from "./app/(public)/about/page.jsx";
import TrustPage from "./app/(public)/trust/page.jsx";
import ContactPage from "./app/(public)/contact/page.jsx";
import GetAppPage from "./app/(public)/get-app/page.jsx";
import HelpPage from "./app/(public)/help/page.jsx";
import PrivacyPage from "./app/(public)/privacy/page.jsx";
import TermsPage from "./app/(public)/terms/page.jsx";
import AppHome from "./app/app/page.jsx";
import OnboardingPage from "./app/app/onboarding/page.jsx";
import SavedPage from "./app/app/saved/page.jsx";
import InspirationPage from "./app/app/guides/page.jsx";
import GuideDetailPage from "./app/app/guides/[slug]/page.jsx";

import AgentsPage from "./app/app/agents/page.jsx";
import UpdatesPage from "./app/app/updates/page.jsx";
import PublicGuidePage from "./app/(public)/guides/[slug]/page.jsx";
import { SharedCollectionPage } from "./components/library/shared-collection-page.jsx";
import { SharedTripPage } from "./components/sharing/shared-trip-page.jsx";
import { InvitePage } from "./components/sharing/invite-page.jsx";
import SettingsProfilePage from "./app/app/settings/profile/page.jsx";
import SettingsPreferencesPage from "./app/app/settings/preferences/page.jsx";
import SettingsAssistantPage from "./app/app/settings/assistant/page.jsx";
import SettingsPersonalizationPage from "./app/app/settings/personalization/page.jsx";
import SettingsAccountPage from "./app/app/settings/account/page.jsx";
import SettingsNotificationsPage from "./app/app/settings/notifications/page.jsx";
import SettingsDataPage from "./app/app/settings/data/page.jsx";
import AppError from "./app/error.jsx";
import NotFoundPage from "./app/not-found.jsx";
import LandingPage from "./app/page.jsx";
import PublicLayout from "./app/(public)/layout.jsx";
import PageLoading from "./app/(public)/loading.jsx";
import SignedInLayout from "./app/app/layout.jsx";
import { RouteMetadata } from "./route-metadata.jsx";
import { ProtectedRoute } from "./components/auth/protected-route.jsx";
import { researchTopics } from "./lib/research-topics.js";
import {
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
  VerifyEmailPage,
} from "./app/auth/pages.jsx";

const TripPage = lazy(() => import("./app/app/trips/[id]/page.jsx"));
const TripsPage = lazy(() => import("./app/app/trips/page.jsx"));
const TripIdeasPage = lazy(() => import("./app/app/trips/[id]/ideas/page.jsx"));
const TripItineraryPage = lazy(
  () => import("./app/app/trips/[id]/itinerary/page.jsx"),
);
const TripBookingsPage = lazy(
  () => import("./app/app/trips/[id]/bookings/page.jsx"),
);
const TripMediaPage = lazy(() => import("./app/app/trips/[id]/media/page.jsx"));
const TripPreferencesPage = lazy(
  () => import("./app/app/trips/[id]/preferences/page.jsx"),
);
const TripCalendarPage = lazy(
  () => import("./app/app/trips/[id]/calendar/page.jsx"),
);
const ControlPage = lazy(() => import("./components/control/control-page.jsx"));
const PlanPage = lazy(() => import("./app/app/plan/page.jsx"));
const ChatPage = lazy(() => import("./components/chats/chat-pages.jsx"));
const ResearchPage = lazy(
  () => import("./components/research/research-page.jsx"),
);
const RunDemoPage = lazy(() => import("./app/dev/run/page.jsx"));

function withMetadata(element, metadata) {
  return (
    <>
      <RouteMetadata {...metadata} />
      <Suspense fallback={<PageLoading />}>{element}</Suspense>
    </>
  );
}

function publicPage(Page, metadata) {
  return withMetadata(
    <PublicLayout>
      <Page />
    </PublicLayout>,
    metadata,
  );
}

function signedInPage(Page, metadata) {
  return withMetadata(
    <ProtectedRoute>
      <SignedInLayout>
        <Suspense fallback={<PageLoading inset />}>
          <Page />
        </Suspense>
      </SignedInLayout>
    </ProtectedRoute>,
    metadata,
  );
}

function authPage(Page) {
  return withMetadata(
    <ProtectedRoute guestOnly>
      <Page />
    </ProtectedRoute>,
  );
}

const tripMetadata = (title, description) => ({
  title: `${title} · TripPilot`,
  description,
});

export const router = createBrowserRouter([
  {
    path: "/",
    element: withMetadata(<LandingPage />),
    errorElement: <AppError />,
  },
  { path: "/get-app", element: publicPage(GetAppPage) },
  { path: "/about", element: publicPage(AboutPage) },
  { path: "/help", element: publicPage(HelpPage) },
  { path: "/contact", element: publicPage(ContactPage) },
  { path: "/privacy", element: publicPage(PrivacyPage) },
  { path: "/terms", element: publicPage(TermsPage) },
  { path: "/trust", element: publicPage(TrustPage) },
  { path: "/login", element: authPage(LoginPage) },
  { path: "/signup", element: authPage(SignupPage) },
  { path: "/forgot-password", element: authPage(ForgotPasswordPage) },
  { path: "/reset-password", element: authPage(ResetPasswordPage) },
  { path: "/verify-email", element: authPage(VerifyEmailPage) },
  {
    path: "/app",
    element: signedInPage(
      AppHome,
      tripMetadata("Home", "Your TripPilot workspace home."),
    ),
  },
  {
    path: "/app/onboarding",
    element: signedInPage(
      OnboardingPage,
      tripMetadata(
        "Set up your assistant",
        "Personalize your TripPilot travel assistant.",
      ),
    ),
  },
  {
    path: "/app/trips",
    element: signedInPage(
      TripsPage,
      tripMetadata("Trips", "Every plan the agents have built for you."),
    ),
  },
  {
    path: "/app/trips/:tripId",
    element: signedInPage(
      TripPage,
      tripMetadata(
        "Trip workspace",
        "Plan, verify, and organize every part of your trip.",
      ),
    ),
  },
  {
    path: "/app/trips/:tripId/ideas",
    element: signedInPage(
      TripIdeasPage,
      tripMetadata("Trip ideas", "Places the attractions agent found."),
    ),
  },
  {
    path: "/app/trips/:tripId/itinerary",
    element: signedInPage(
      TripItineraryPage,
      tripMetadata("Itinerary", "Your verified day-by-day plan."),
    ),
  },
  {
    path: "/app/trips/:tripId/bookings",
    element: signedInPage(
      TripBookingsPage,
      tripMetadata("Bookings", "Indicative transport and stay costs."),
    ),
  },
  {
    path: "/app/trips/:tripId/media",
    element: signedInPage(
      TripMediaPage,
      tripMetadata("Trip media", "Photos and documents for this trip."),
    ),
  },
  {
    path: "/app/trips/:tripId/preferences",
    element: signedInPage(
      TripPreferencesPage,
      tripMetadata("Trip preferences", "Set travel preferences for one trip."),
    ),
  },
  {
    path: "/app/trips/:tripId/calendar",
    element: signedInPage(
      TripCalendarPage,
      tripMetadata("Trip calendar", "Your plan on a calendar."),
    ),
  },
  {
    path: "/app/control",
    element: signedInPage(
      ControlPage,
      tripMetadata("Control Center", "Inspect each specialist's real work."),
    ),
  },
  {
    path: "/app/plan",
    element: signedInPage(
      PlanPage,
      tripMetadata("Plan a trip", "Plan a trip with the TripPilot agents."),
    ),
  },
  ...researchTopics.map((topic) => ({
    path: topic.to,
    element: signedInPage(
      () => <ResearchPage key={topic.kind} topic={topic} />,
      tripMetadata(topic.label, `${topic.prompt} for your destination.`),
    ),
  })),
  {
    path: "/app/saved",
    element: signedInPage(
      SavedPage,
      tripMetadata("Saved", "Saved places and collections."),
    ),
  },
  {
    path: "/app/inspiration",
    element: signedInPage(
      InspirationPage,
      tripMetadata("Inspiration", "Guides written for your next trip."),
    ),
  },
  {
    path: "/app/inspiration/:slug",
    element: signedInPage(
      GuideDetailPage,
      tripMetadata("Guide", "A guide from TripPilot."),
    ),
  },
  { path: "/app/create", element: <Navigate to="/app/inspiration" replace /> },
  {
    path: "/app/agents",
    element: signedInPage(
      AgentsPage,
      tripMetadata(
        "Agents",
        "Watch prices, rain and new places on a schedule.",
      ),
    ),
  },
  {
    path: "/app/updates",
    element: signedInPage(
      UpdatesPage,
      tripMetadata("Updates", "What your watch agents found."),
    ),
  },
  {
    path: "/share/collections/:token",
    element: publicPage(
      SharedCollectionPage,
      tripMetadata(
        "Shared collection",
        "A read-only collection of saved places.",
      ),
    ),
  },
  {
    path: "/share/trips/:token",
    element: publicPage(
      SharedTripPage,
      tripMetadata("Shared trip", "A read-only plan shared with you."),
    ),
  },
  {
    path: "/invite/:token",
    element: publicPage(
      InvitePage,
      tripMetadata("Trip invite", "Open a shared TripPilot trip."),
    ),
  },
  {
    path: "/guides/:slug",
    element: publicPage(
      PublicGuidePage,
      tripMetadata("Guide", "A published TripPilot guide."),
    ),
  },
  ...[
    ["profile", SettingsProfilePage, "Profile"],
    ["preferences", SettingsPreferencesPage, "Preferences"],
    ["assistant", SettingsAssistantPage, "Assistant"],
    ["personalization", SettingsPersonalizationPage, "Personalization"],
    ["account", SettingsAccountPage, "Account"],
    ["notifications", SettingsNotificationsPage, "Notifications"],
    ["data", SettingsDataPage, "Data"],
  ].map(([slug, Page, title]) => ({
    path: `/app/settings/${slug}`,
    element: signedInPage(
      Page,
      tripMetadata(`${title} settings`, `${title} settings.`),
    ),
  })),
  {
    path: "/app/chats",
    element: signedInPage(
      ChatPage,
      tripMetadata("Chats", "Your TripPilot planning runs."),
    ),
  },
  {
    path: "/app/chats/new",
    element: signedInPage(
      () => <ChatPage mode="new" />,
      tripMetadata("New chat", "Start planning a trip with TripPilot."),
    ),
  },
  {
    path: "/app/chats/:chatId",
    element: signedInPage(
      ChatPage,
      tripMetadata("Trip chat", "Continue your planning conversation."),
    ),
  },
  { path: "/dev/run", element: withMetadata(<RunDemoPage />) },
  {
    path: "/app/live",
    element: <Navigate to="/app/trips" replace />,
  },
  { path: "*", element: withMetadata(<NotFoundPage />) },
]);

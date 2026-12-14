// Renders the signed-in home dashboard and mock discovery feed.
import { useQuery } from "@tanstack/react-query";
import { CapabilityGrid } from "../control/capability-grid.jsx";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  BedDouble,
  CloudSun,
  Compass,
  MapPin,
  Plane,
  ReceiptText,
  Sparkles,
  Star,
} from "lucide-react";
import { useAuth } from "../../lib/auth/auth-context.jsx";
import { apiClient } from "../../lib/api";
import { useOnboardingStore } from "../../lib/onboarding/store.js";
import { useDiscoveries } from "../../lib/api/queries.js";
import { ProductTour } from "../onboarding/product-tour.jsx";
import { Button, Chip, Skeleton } from "../ui";

const actionCards = [
  {
    title: "Set up your assistant",
    body: "Save your travel preferences.",
    icon: Sparkles,
    tone: "setup",
    action: "setup",
  },
  {
    title: "Plan a trip",
    body: "Build an itinerary from your dates and budget.",
    icon: Plane,
    tone: "plan",
    action: "plan",
  },
  {
    title: "Add a booking",
    body: "Keep confirmations with your plans.",
    icon: ReceiptText,
    tone: "booking",
    action: "booking",
  },
  {
    title: "Browse guides",
    body: "Find destinations and places to visit.",
    icon: Compass,
    tone: "local",
    action: "guides",
  },
];

function DiscoveryCard({ item, compact, Icon }) {
  const image = item.image;
  const body = (
    <>
      <div className="home-discovery-image-wrap">
        {image ? (
          <img
            alt=""
            className="home-discovery-image"
            loading="lazy"
            src={image}
          />
        ) : (
          <Icon aria-hidden="true" size={20} />
        )}
      </div>
      {compact && item.tripId ? (
        <ArrowUpRight
          aria-hidden="true"
          className="home-discovery-arrow"
          size={16}
        />
      ) : null}
      <div className="home-discovery-copy">
        <div>
          <h3>{item.name}</h3>
          <p>{item.category}</p>
        </div>
        {typeof item.rating === "number" ? (
          <div className="home-discovery-meta">
            <span>
              <Star aria-hidden="true" />
              {item.rating.toFixed(1)}
            </span>
            {item.priceLevel ? (
              <span>{"₹".repeat(item.priceLevel)}</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
  // A rail item is a discovery from a run, so it opens that trip's plan.
  if (!item.tripId)
    return <article className="home-discovery-card">{body}</article>;
  return (
    <Link
      className="home-discovery-card"
      to={`/app/trips/${encodeURIComponent(item.tripId)}`}
    >
      {body}
    </Link>
  );
}

function FeedRow({ title, icon: Icon, items }) {
  const railId = `feed-${title.toLocaleLowerCase().replaceAll(" ", "-")}`;
  const compact = items?.every((item) => !item.image);
  return (
    <section className="home-feed-section" aria-label={title}>
      <div className="home-feed-heading">
        <div className="home-feed-title">
          <span>
            <Icon aria-hidden="true" />
          </span>
          <h2>{title}</h2>
        </div>
        {!compact && items?.length > 1 ? (
          <div className="home-feed-arrows">
            <button
              aria-label={`Scroll ${title} left`}
              onClick={() =>
                document
                  .getElementById(railId)
                  ?.scrollBy({ left: -320, behavior: "smooth" })
              }
              type="button"
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              aria-label={`Scroll ${title} right`}
              onClick={() =>
                document
                  .getElementById(railId)
                  ?.scrollBy({ left: 320, behavior: "smooth" })
              }
              type="button"
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
      <div
        className={`home-discovery-rail${compact ? " is-compact" : ""}`}
        id={railId}
      >
        {items?.map((item) => (
          <DiscoveryCard
            item={item}
            key={item.id}
            compact={compact}
            Icon={Icon}
          />
        ))}
        {!items ? (
          <>
            <Skeleton className="h-64 w-72" />
            <Skeleton className="h-64 w-72" />
          </>
        ) : null}
        {items && !items.length ? (
          <p className="home-feed-empty">
            Run a plan to see {title.toLocaleLowerCase()} here.
          </p>
        ) : null}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiClient.getProfile(),
  });
  const { data: assistant } = useQuery({
    queryKey: ["assistant"],
    queryFn: () => apiClient.getAssistantSettings(),
  });
  const { data: discoveries } = useDiscoveries();
  const { data: weather } = useQuery({
    queryKey: ["home-weather"],
    queryFn: () => apiClient.getHomeWeather(),
  });

  const onboardingProfile = useOnboardingStore((state) => state.profile);
  const onboardingStatus = useOnboardingStore((state) => state.status);
  const setupComplete =
    onboardingStatus === "complete" && Boolean(onboardingProfile);
  const firstName = setupComplete
    ? onboardingProfile.basics.firstName
    : (profile?.name &&
      profile.name !== "TripPilot traveler" &&
      profile.name !== "Traveler"
        ? profile.name
        : session?.name
      )
        ?.trim()
        .split(/\s+/)[0] || "traveler";
  const paceLabel = {
    slow: "Relaxed",
    balanced: "Balanced",
    full: "Full",
  };
  const budgetLabel = {
    budget: "Budget",
    balanced: "Comfortable",
    premium: "Premium",
    luxury: "Luxury",
  };
  const foodSummary = setupComplete
    ? onboardingProfile.travelStyle.food
        .map((item) =>
          item === "no-preference"
            ? "No food preference"
            : item[0].toUpperCase() + item.slice(1),
        )
        .join(", ")
    : "";

  function handleAction(action) {
    if (action === "setup") navigate("/app/onboarding");
    else if (action === "plan") navigate("/app/plan");
    else if (action === "booking") navigate("/app/trips?tab=bookings");
    else navigate("/app/inspiration");
  }

  const stays = discoveries?.filter((place) => place.type === "stay") ?? [];
  const places = discoveries?.filter((place) => place.type !== "stay") ?? [];

  return (
    <main className="home-dashboard">
      <ProductTour onStartPlanning={() => navigate("/app/plan")} />
      <section className="home-welcome">
        <div>
          <h1>Welcome, {firstName}</h1>
          <p>Start a plan or review your trips.</p>
        </div>
        <Button
          className="home-setup-primary"
          onClick={() => navigate("/app/onboarding")}
        >
          <Sparkles aria-hidden="true" />
          {setupComplete ? "Edit travel profile" : "Set up travel profile"}
          <ArrowRight aria-hidden="true" />
        </Button>
      </section>

      <section aria-label="Quick actions" className="home-action-grid">
        {actionCards.map(({ title, body, icon: Icon, tone, action }) => (
          <button
            className={`home-action-card tone-${tone} ${action === "setup" && setupComplete ? "is-complete" : ""}`}
            key={action}
            onClick={() => handleAction(action)}
            type="button"
          >
            <span className="home-action-icon">
              {action === "setup" && setupComplete ? (
                <Check aria-hidden="true" />
              ) : (
                <Icon aria-hidden="true" />
              )}
            </span>
            <span className="home-action-copy">
              <strong>
                {action === "setup" && setupComplete
                  ? "Assistant setup complete"
                  : title}
              </strong>
              <small>
                {action === "setup" && setupComplete
                  ? "Review your travel profile."
                  : body}
              </small>
            </span>
            <ArrowRight aria-hidden="true" className="home-action-arrow" />
          </button>
        ))}
      </section>

      <CapabilityGrid />

      <section className="home-assistant-card">
        <div className="home-assistant-orb">
          <Sparkles aria-hidden="true" />
        </div>
        <div className="home-assistant-main">
          {assistant?.name && assistant.name !== "TripPilot" ? (
            <p className="home-eyebrow">{assistant.name}</p>
          ) : null}
          <h2>Travel preferences</h2>
          <p>
            {setupComplete
              ? `${onboardingProfile.basics.homeCity} home base · ${paceLabel[onboardingProfile.travelStyle.pace]} pace · ${foodSummary} · ${budgetLabel[onboardingProfile.travelStyle.budgetLevel]}`
              : "Add your home city, preferred pace, and budget range."}
          </p>
        </div>
        <Button onClick={() => navigate("/app/chats/new")} variant="secondary">
          Ask the assistant
          <ArrowRight aria-hidden="true" />
        </Button>
      </section>

      <section className="home-for-you">
        <header className="home-for-you-header">
          <div>
            <h2>Places and stays</h2>
          </div>
          <Chip className="home-weather-chip">
            <CloudSun aria-hidden="true" />
            {weather
              ? `${weather.city} · ${weather.temperatureC}° · ${weather.summary}`
              : "Weather appears after your first plan"}
          </Chip>
        </header>
        <FeedRow title="Stays" icon={BedDouble} items={stays} />
        <FeedRow title="Places" icon={MapPin} items={places} />
      </section>
    </main>
  );
}

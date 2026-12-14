// Shows published destination guides and saves their places to the workspace.
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Bookmark, Check, MapPin, Search, X } from "lucide-react";
import {
  useGuides,
  useSavedPlaces,
  useSaveGuide,
} from "../../lib/api/queries.js";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { cityPhoto } from "../../lib/guide-images.js";

const destinations = {
  "goa-beyond-the-beach": {
    image: "goa",
    region: "Goa",
    summary:
      "Walk through Fontainhas, visit Old Goa, and finish the day at Miramar Beach.",
  },
  "hampi-in-two-days": {
    image: "hampi",
    region: "Karnataka",
    summary:
      "Spend two days exploring the temples, the Tungabhadra River, and Matanga Hill.",
  },
  "jaipur-without-the-rush": {
    image: "jaipur",
    region: "Rajasthan",
    summary:
      "Visit Hawa Mahal and the City Palace, then head north to Amber Fort and its nearby stepwell.",
  },
  "kochi-harbour-days": {
    image: "kochi",
    region: "Kerala",
    summary:
      "Follow the Fort Kochi waterfront from the fishing nets to the spice lanes of Mattancherry.",
  },
  "varanasi-river-mornings": {
    image: "varanasi",
    region: "Uttar Pradesh",
    summary:
      "Start at the ghats, take a boat along the Ganges, and explore the lanes above the river.",
  },
  "udaipur-lake-circuit": {
    image: "udaipur",
    region: "Rajasthan",
    summary:
      "Explore the City Palace and the old city before taking in Lake Pichola from the shore.",
  },
  "panaji-first-timers": { image: "goa", region: "Goa" },
  "goa-slow-coast": { image: "goa", region: "Goa" },
};

function destinationFor(guide) {
  return Object.hasOwn(destinations, guide.slug)
    ? destinations[guide.slug]
    : {};
}

function GuideCard({ guide, savedIds, featured = false }) {
  const save = useSaveGuide();
  const destination = destinationFor(guide);
  const count = guide.places.length;
  const cover = destination.image
    ? `/images/landing/guide-${destination.image}.webp`
    : cityPhoto(guide.destination.city)?.image;
  const saved =
    count > 0 &&
    (savedIds
      ? guide.places.every((place) => savedIds.has(place.id))
      : save.isSuccess);
  const placeCount = `${count} ${count === 1 ? "place" : "places"}`;

  return (
    <article
      className={`library-guide-card${featured ? " library-guide-featured" : ""}`}
    >
      <div
        className={`library-guide-cover${cover ? "" : " library-guide-cover-empty"}`}
      >
        {cover ? (
          <img
            alt=""
            className={`library-guide-image-${destination.image}`}
            src={cover}
            loading={featured ? "eager" : "lazy"}
            decoding="async"
          />
        ) : (
          <MapPin aria-hidden="true" size={40} />
        )}
      </div>
      <div className="library-guide-card-body">
        <p className="library-guide-location">
          {guide.destination.city}
          {destination.region && destination.region !== guide.destination.city
            ? `, ${destination.region}`
            : ""}
        </p>
        <h2 className="display-font">{guide.title}</h2>
        <p className="library-guide-description">
          {destination.summary ?? guide.summary}
        </p>
        <div className="library-guide-actions">
          <Link
            aria-label={`Read guide: ${guide.title}`}
            className="library-guide-read"
            to={`/app/inspiration/${encodeURIComponent(guide.slug)}`}
          >
            Read guide <ArrowUpRight aria-hidden="true" size={17} />
          </Link>
          {count ? (
            <Button
              aria-label={`${saved ? "Saved" : "Save"} ${placeCount} from ${guide.title}`}
              className="library-guide-save"
              disabled={saved || save.isPending}
              onClick={() => save.mutate(guide.id)}
              variant="outline"
            >
              {saved ? (
                <Check aria-hidden="true" size={16} />
              ) : (
                <Bookmark aria-hidden="true" size={16} />
              )}
              {saved
                ? "Saved"
                : save.isPending
                  ? "Saving…"
                  : `Save ${placeCount}`}
            </Button>
          ) : null}
        </div>
        {save.isError ? (
          <p className="library-error" role="alert">
            Couldn’t save these places. Try again.
          </p>
        ) : null}
        {save.isSuccess ? (
          <span className="sr-only" role="status">
            {placeCount} saved to your library.
          </span>
        ) : null}
      </div>
    </article>
  );
}

export function InspirationPage() {
  const guides = useGuides();
  const savedPlaces = useSavedPlaces();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const savedIds = savedPlaces.data
    ? new Set(savedPlaces.data.map((place) => place.id))
    : null;
  const visible = (guides.data ?? []).filter((guide) => {
    if (guide.status !== "published") return false;
    if (!needle) return true;
    return [
      guide.title,
      guide.destination.city,
      guide.destination.country,
      destinationFor(guide).region,
      ...guide.places.map((place) => place.name),
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });
  const featured =
    !needle &&
    visible.find((guide) => guide.destination.city.toLowerCase() === "goa");

  return (
    <main className="library-page library-guides-page">
      <header className="library-guides-header">
        <div>
          <h1 className="display-font">Travel guides</h1>
          <p>Explore a destination and save the stops you want to visit.</p>
        </div>
        <div
          className="library-guide-search"
          role="search"
          aria-label="Find a guide"
        >
          <Search aria-hidden="true" size={18} />
          <Input
            aria-label="Search guides"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Jaipur, Hawa Mahal…"
            type="search"
            value={query}
          />
          {query ? (
            <Button
              aria-label="Clear search"
              onClick={() => setQuery("")}
              variant="ghost"
            >
              <X aria-hidden="true" size={17} />
            </Button>
          ) : null}
        </div>
      </header>

      {guides.isPending ? (
        <p className="library-guide-state" role="status">
          Loading guides…
        </p>
      ) : guides.isError ? (
        <div className="library-guide-state" role="alert">
          <p>Couldn’t load guides.</p>
          <Button onClick={() => void guides.refetch()} variant="outline">
            Try again
          </Button>
        </div>
      ) : !visible.length ? (
        <div className="library-guide-state" role="status">
          <p>
            {needle
              ? `No guides match “${query.trim()}”.`
              : "No published guides yet."}
          </p>
          {needle ? (
            <Button onClick={() => setQuery("")} variant="outline">
              Show all guides
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          {needle ? (
            <p className="library-guide-result-count" role="status">
              {visible.length} {visible.length === 1 ? "guide" : "guides"} found
            </p>
          ) : null}
          {featured ? (
            <GuideCard
              guide={featured}
              key={featured.id}
              savedIds={savedIds}
              featured
            />
          ) : null}
          <div className="library-guide-grid">
            {visible
              .filter((guide) => guide.id !== featured?.id)
              .map((guide) => (
                <GuideCard guide={guide} key={guide.id} savedIds={savedIds} />
              ))}
          </div>
        </>
      )}
    </main>
  );
}

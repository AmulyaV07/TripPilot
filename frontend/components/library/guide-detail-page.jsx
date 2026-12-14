// Reads one guide; the public route renders the same view outside the app shell.
import { Link, useParams } from "react-router-dom";
import { BookmarkPlus, MapPin } from "lucide-react";
import { useGuide, useSaveGuide } from "../../lib/api/queries.js";
import { Button } from "../ui/button";
import { cityPhoto, placePhoto } from "../../lib/guide-images.js";
import { SharePlace } from "./share-place.jsx";
import "../../app/control.css";

export function GuideDetailPage() {
  const { slug } = useParams();
  const guide = useGuide(slug);
  const saveGuide = useSaveGuide();

  if (guide.isLoading) {
    return (
      <section className="library-page">
        <p className="library-muted">Loading guide…</p>
      </section>
    );
  }
  if (guide.isError || !guide.data) {
    return (
      <section className="library-page">
        <h1 className="display-font">Guide not available</h1>
        <p className="library-muted">
          This guide is unpublished, or the link is wrong.
        </p>
        <Link className="library-link" to="/app/inspiration">
          Back to inspiration
        </Link>
      </section>
    );
  }

  const item = guide.data;
  const paragraphs = item.body.split(/\n{2,}/).filter(Boolean);

  return (
    <article className="library-page library-guide">
      <header>
        <p className="library-eyebrow">
          <MapPin aria-hidden="true" /> {item.destination.city}
          {item.destination.country ? `, ${item.destination.country}` : ""}
        </p>
        <h1 className="display-font">{item.title}</h1>
        <p className="library-lead">{item.summary}</p>
        <p className="library-muted">
          {item.status === "draft"
            ? "Draft · only you can read this"
            : "Published guide"}
        </p>
        <div className="library-row-actions">
          <Button onClick={() => saveGuide.mutate(item.id)}>
            <BookmarkPlus aria-hidden="true" /> Save all {item.places.length}{" "}
            places
          </Button>
          <Link
            className="library-link"
            to={{
              pathname: "/app/plan",
              search: new URLSearchParams({
                destination: item.destination.city,
                ...(item.destination.country
                  ? { country: item.destination.country }
                  : {}),
              }).toString(),
            }}
          >
            Plan a trip here
          </Link>
        </div>
      </header>

      {cityPhoto(item.destination.city) ? (
        <img
          alt=""
          className="library-hero"
          src={cityPhoto(item.destination.city).image}
        />
      ) : null}

      <div className="library-prose">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <section>
        <h2>Places in this guide</h2>
        <ol className="library-place-list">
          {item.places.map((place) => {
            const photo = placePhoto(place.name);
            return (
              <li key={place.id}>
                {photo ? (
                  <a href={photo.url} rel="noreferrer" target="_blank">
                    <img
                      alt={place.name}
                      className="library-thumb is-large"
                      loading="lazy"
                      src={photo.image}
                    />
                  </a>
                ) : null}
                <div>
                  <strong>{place.name}</strong>
                  {place.note ? <span>{place.note}</span> : null}
                  {photo ? <small>Photo via Wikipedia</small> : null}
                </div>
                <a
                  className="library-link"
                  href={`https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`}
                  rel="noreferrer"
                  target="_blank"
                >
                  Map
                </a>
                <SharePlace place={{ ...place, sourceUrl: photo?.url }} />
              </li>
            );
          })}
        </ol>
      </section>
    </article>
  );
}

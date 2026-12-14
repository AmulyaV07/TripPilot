// Shows sourced restaurant suggestions and the existing trip food allowance.
import { ExternalLink, Utensils } from "lucide-react";
import "../../app/trip-events.css";

import { LocalGuide } from "./local-guide.jsx";

export function TripDining({ dining, breakdown, city, loading }) {
  const places = dining?.data?.places ?? [];
  const foodAllowance = breakdown?.lines?.food;
  const money =
    typeof foodAllowance === "number"
      ? new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: breakdown.currency,
          maximumFractionDigits: 0,
        }).format(foodAllowance)
      : null;
  const guide = dining?.data?.guide;

  return (
    <section className="trip-events" aria-label="Food and dining">
      <header>
        <h2>
          <Utensils size={16} aria-hidden="true" /> Food and dining
        </h2>
      </header>
      {money ? (
        <p className="trip-events-note">
          {money} estimated meal allowance, already included in your trip
          budget.
        </p>
      ) : null}
      {places.length ? (
        <>
          <ul className="trip-events-list">
            {places.map((place) => (
              <li key={place.id}>
                <div>
                  <strong>{place.name}</strong>
                  {place.description ? <span>{place.description}</span> : null}
                </div>
                <a href={place.sourceUrl} rel="noreferrer" target="_blank">
                  Map entry <ExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="trip-events-note">
            {dining.data.source} · Check hours, menus, dietary needs, and prices
            with the restaurant.
          </p>
        </>
      ) : guide ? (
        <LocalGuide guide={guide} />
      ) : (
        <p className="trip-events-note">
          {loading
            ? "Loading dining research…"
            : !dining
              ? "Dining research is available on newly generated trips."
              : "Dining guidance is unavailable for this run."}
        </p>
      )}
      {!loading && !places.length && city ? (
        <a
          href={`https://en.wikivoyage.org/wiki/${encodeURIComponent(city.split(",")[0].trim())}#Eat`}
          target="_blank"
          rel="noreferrer"
        >
          Read the Wikivoyage dining guide
        </a>
      ) : null}
    </section>
  );
}

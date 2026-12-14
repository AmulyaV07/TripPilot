// Renders a printable day-by-day itinerary and copyable text summary.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Copy, Printer } from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import {
  itineraryCostLabel,
  itineraryTimeLabel,
} from "../../lib/itinerary-display.js";
import { Button } from "../ui/button.jsx";
import { BookingHandoffDrawer } from "../bookings/booking-handoff-drawer.jsx";
import { Skeleton } from "../ui/skeleton.jsx";

export function formatItineraryText(trip) {
  const lines = [
    `${trip.title}`,
    `${trip.origin.city} → ${trip.destination.city}`,
    "",
  ];
  (trip.itinerary?.days ?? []).forEach((day, index) => {
    lines.push(
      `Day ${index + 1} · ${new Date(`${day.date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}`,
    );
    day.items.forEach((item) =>
      lines.push(
        `• ${item.title} — ${itineraryCostLabel(item, trip.currency)}`,
      ),
    );
    lines.push("");
  });
  lines.push(
    `Estimated total (priced items): ${new Intl.NumberFormat("en-IN", { style: "currency", currency: trip.currency, maximumFractionDigits: 0 }).format(trip.itinerary?.estimatedTotal ?? 0)}`,
  );
  return lines.join("\n");
}

export default function TripItineraryPage({ client = apiClient }) {
  const { tripId = "" } = useParams();
  const [copyState, setCopyState] = useState("idle");
  const copied = copyState === "copied";
  const tripQuery = useQuery({
    queryKey: ["trips", tripId],
    queryFn: () => client.getTrip(tripId),
    enabled: Boolean(tripId),
  });
  const trip = tripQuery.data;
  const copy = async () => {
    if (!trip) return;
    try {
      await navigator.clipboard.writeText(formatItineraryText(trip));
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 1800);
    } catch {
      setCopyState("error");
    }
  };

  if (tripQuery.isPending)
    return (
      <main className="trip-itinerary-page">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="itinerary-skeleton" />
      </main>
    );
  if (tripQuery.isError)
    return (
      <main className="trip-itinerary-page">
        <section className="trip-itinerary-state">
          <h1>Itinerary unavailable</h1>
          <p>We couldn’t load this trip’s schedule.</p>
          <Button onClick={() => void tripQuery.refetch()}>Try again</Button>
        </section>
      </main>
    );
  if (!trip)
    return (
      <main className="trip-itinerary-page">
        <section className="trip-itinerary-state">
          <h1>Trip not found</h1>
          <Link className="ui-button ui-button-outline" to="/app/trips">
            Back to trips
          </Link>
        </section>
      </main>
    );

  const days = trip.itinerary?.days ?? [];
  if (!days.length)
    return (
      <main className="trip-itinerary-page">
        <header className="trip-itinerary-heading">
          <div>
            <Link to={`/app/trips/${tripId}`}>
              <ArrowLeft size={15} /> {trip.title}
            </Link>
            <h1>Itinerary</h1>
            <p>No itinerary has been added yet.</p>
          </div>
          <Link
            className="ui-button ui-button-primary"
            to={`/app/trips/${tripId}/ideas`}
          >
            Add trip ideas
          </Link>
        </header>
        <section className="trip-itinerary-state">
          <h2>Your days are open</h2>
          <p>Add places from Ideas to start building this itinerary.</p>
        </section>
      </main>
    );

  return (
    <main className="trip-itinerary-page">
      <header className="trip-itinerary-heading">
        <div>
          <Link to={`/app/trips/${tripId}`}>
            <ArrowLeft size={15} /> {trip.title}
          </Link>
          <span className="trip-eyebrow">TRIP PLAN</span>
          <h1>Your itinerary</h1>
          <p>
            {trip.origin.city} → {trip.destination.city} · {days.length} days ·{" "}
            {trip.travelers} travelers
          </p>
        </div>
        <div className="trip-itinerary-actions">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer size={15} /> Print
          </Button>
          <Button onClick={() => void copy()}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Copied" : "Copy itinerary"}
          </Button>
          {copyState === "error" ? (
            <p role="alert">Could not copy the itinerary.</p>
          ) : null}
        </div>
      </header>
      <div className="trip-itinerary-print-title">
        <strong>TripPilot</strong>
        <span>Travel plan</span>
      </div>
      <div className="trip-itinerary-days">
        {days.map((day, index) => (
          <section className="trip-itinerary-day" key={day.date}>
            <header>
              <span className="trip-itinerary-day-number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <span className="trip-eyebrow">DAY {index + 1}</span>
                <h2>
                  {new Date(`${day.date}T12:00:00`).toLocaleDateString(
                    "en-IN",
                    { weekday: "long", day: "numeric", month: "long" },
                  )}
                </h2>
              </div>
            </header>
            {day.items.length ? (
              <ol>
                {day.items.map((item) => (
                  <li key={item.id}>
                    <span className="trip-itinerary-time">
                      {itineraryTimeLabel(item)}
                    </span>
                    <span className="trip-itinerary-item-copy">
                      <strong>{item.title}</strong>
                    </span>
                    <strong className="trip-itinerary-cost">
                      {itineraryCostLabel(item, trip.currency)}
                    </strong>
                    <BookingHandoffDrawer item={item} trip={trip} />
                  </li>
                ))}
              </ol>
            ) : (
              <div className="trip-itinerary-empty-day">
                No stops planned yet.{" "}
                <Link to={`/app/trips/${tripId}/ideas`}>Add an idea</Link>
              </div>
            )}
          </section>
        ))}
      </div>
      <footer className="trip-itinerary-total">
        <span>Estimated trip total</span>
        <strong>
          {new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: trip.currency,
            maximumFractionDigits: 0,
          }).format(trip.itinerary?.estimatedTotal ?? 0)}
        </strong>
      </footer>
      <p className="trip-itinerary-disclaimer">
        Times and prices are planning estimates, not timetables or quotes. The
        return fare is assumed equal to the outbound fare. The 10% contingency
        is shown in the budget, not in these items. Confirm availability with
        each provider.
      </p>
    </main>
  );
}

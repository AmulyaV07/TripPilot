// Read-only public view of a shared trip; the API sends no private fields.
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Lock, Users } from "lucide-react";
import { apiClient } from "../../lib/api/index.js";

const prettyDate = (value) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const money = (value, currency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);

export function SharedTripPage() {
  const { token } = useParams();
  const trip = useQuery({
    queryKey: ["shared-trip", token],
    queryFn: () => apiClient.getSharedTrip(token),
    enabled: Boolean(token),
    retry: false,
  });

  if (trip.isLoading) {
    return (
      <main className="shared-trip">
        <p className="share-muted">Opening the shared plan…</p>
      </main>
    );
  }
  if (trip.isError || !trip.data) {
    return (
      <main className="shared-trip">
        <h1>This shared trip is no longer available</h1>
        <p className="share-muted">
          The link may have been revoked, or it was never valid.
        </p>
      </main>
    );
  }

  const plan = trip.data;
  return (
    <article className="shared-trip">
      <header>
        <p className="share-eyebrow">
          <Lock size={13} /> Read-only shared plan
        </p>
        <h1>
          {plan.origin.city} to {plan.destination.city}
        </h1>
        <p className="share-muted">
          <CalendarDays size={14} /> {prettyDate(plan.departureDate)} to{" "}
          {prettyDate(plan.returnDate)} · <Users size={14} /> {plan.travelers}{" "}
          traveller{plan.travelers === 1 ? "" : "s"}
        </p>
      </header>

      {plan.cost ? (
        <section className="shared-trip-cost">
          <strong>{money(plan.cost.total, plan.cost.currency)}</strong>
          <span>of {money(plan.cost.budget, plan.cost.currency)} budget</span>
          <small>Estimated costs, not live quotes.</small>
        </section>
      ) : null}

      {plan.itinerary ? (
        <div className="shared-trip-days">
          {plan.itinerary.days.map((day) => (
            <section className="shared-trip-day" key={day.date}>
              <h2>{prettyDate(day.date)}</h2>
              <ul>
                {day.items.map((item) => (
                  <li key={item.id}>
                    <strong>{item.title}</strong>
                    {item.estimatedCost > 0 ? (
                      <span>
                        {money(item.estimatedCost, plan.itinerary.currency)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="share-muted">
          This trip does not have a finished plan yet.
        </p>
      )}

      <footer className="share-muted">
        Shared with TripPilot. Notes, receipts and confirmation codes stay
        private.
      </footer>
    </article>
  );
}

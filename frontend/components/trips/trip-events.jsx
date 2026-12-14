// Local events for the trip destination between its dates.
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ExternalLink, Ticket } from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import "../../app/trip-events.css";

const prettyDate = (value) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

export default function TripEvents({
  tripId,
  city,
  from,
  to,
  client = apiClient,
}) {
  const query = useQuery({
    queryKey: ["events", tripId, city, from, to],
    queryFn: () => client.listEvents({ city, from, to }),
    enabled: Boolean(city && from && to),
    staleTime: 5 * 60 * 1000,
  });
  if (!city || !from || !to) return null;

  const eventSearch = new URL("https://www.google.com/search");
  eventSearch.searchParams.set("q", `events in ${city} ${from} to ${to}`);
  const events = query.data?.events ?? [];
  return (
    <section className="trip-events" aria-label="Local events">
      <header>
        <h2>
          <Ticket size={16} aria-hidden="true" /> Local events
        </h2>
      </header>
      {query.isPending ? (
        <p className="trip-events-note">Checking events in {city}…</p>
      ) : null}
      {query.isError ? (
        <p className="trip-events-note">Check event listings for your dates.</p>
      ) : null}
      {events.length ? (
        <ul className="trip-events-list">
          {events.map((event) => (
            <li key={event.id}>
              <div>
                <strong>{event.name}</strong>
                <span>
                  <CalendarDays size={13} aria-hidden="true" />{" "}
                  {prettyDate(event.date)}
                  {event.time ? ` · ${event.time}` : ""}
                  {event.venue ? ` · ${event.venue}` : ""}
                </span>
              </div>
              <a href={event.url} rel="noreferrer" target="_blank">
                Details <ExternalLink size={13} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {query.data && !events.length ? (
        <p className="trip-events-note">
          {query.data.source === "none"
            ? "Browse event listings for this destination and date range."
            : (query.data.note ??
              `No listed events in ${city} for these dates.`)}
        </p>
      ) : null}
      {!query.isPending &&
      !events.length &&
      query.data?.source !== "fixtures" ? (
        <a href={eventSearch.href} target="_blank" rel="noreferrer">
          Search events in {city} <ExternalLink size={13} aria-hidden="true" />
        </a>
      ) : null}
      {query.data?.source === "fixtures" ? (
        <p className="trip-events-note">Sample event listings for the demo.</p>
      ) : query.data?.source === "ticketmaster" ? (
        <p className="trip-events-note">Listings provided by Ticketmaster.</p>
      ) : null}
    </section>
  );
}

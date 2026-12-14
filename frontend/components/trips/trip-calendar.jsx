// Displays trip dates and bookings in a month view and exports them as iCalendar.
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Download } from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Skeleton } from "../ui/skeleton.jsx";

const dayMs = 24 * 60 * 60 * 1000;
const dateText = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const escapeIcs = (value) =>
  String(value)
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replace(/\r\n?|\n/g, "\\n");
const nextDate = (value) =>
  new Date(new Date(`${value}T00:00:00Z`).getTime() + dayMs)
    .toISOString()
    .slice(0, 10);

export function formatCalendarIcs(trip, bookings = []) {
  const events = [
    ...(trip.itinerary?.days ?? []).flatMap((day, index) =>
      day.items.length
        ? day.items.map((item) => ({ date: day.date, title: item.title }))
        : [
            {
              date: day.date,
              title: `Day ${index + 1} in ${trip.destination.city}`,
            },
          ],
    ),
    ...bookings
      .filter((booking) => booking.tripId === trip.id)
      .map((booking) => ({ date: booking.date, title: booking.title })),
  ];
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TripPilot//Trip Calendar//EN",
    "CALSCALE:GREGORIAN",
    ...events.flatMap((event, index) => [
      "BEGIN:VEVENT",
      `UID:${escapeIcs(`${trip.id}-${index}@trippilot`)}`,
      `DTSTAMP:${new Date()
        .toISOString()
        .replaceAll(/[-:]/g, "")
        .replace(/\.\d{3}/, "")}`,
      `DTSTART;VALUE=DATE:${event.date.replaceAll("-", "")}`,
      `DTEND;VALUE=DATE:${nextDate(event.date).replaceAll("-", "")}`,
      `SUMMARY:${escapeIcs(event.title)}`,
      `DESCRIPTION:${escapeIcs(`${trip.title} · ${trip.destination.city}`)}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

function monthCells(monthDate) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

export default function TripCalendarPage({ client = apiClient }) {
  const { tripId = "" } = useParams();
  const tripQuery = useQuery({
    queryKey: ["trips", tripId],
    queryFn: () => client.getTrip(tripId),
  });
  const bookingsQuery = useQuery({
    queryKey: ["bookings"],
    queryFn: () => client.listBookings(),
  });
  const monthDate = useMemo(() => {
    const departure = tripQuery.data?.departureDate;
    return departure ? new Date(`${departure}T12:00:00`) : new Date();
  }, [tripQuery.data?.departureDate]);
  const cells = useMemo(() => monthCells(monthDate), [monthDate]);
  const trip = tripQuery.data;

  if (tripQuery.isPending || bookingsQuery.isPending)
    return (
      <main className="trip-calendar-page">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="trip-calendar-skeleton" />
      </main>
    );
  if (tripQuery.isError || bookingsQuery.isError)
    return (
      <main className="trip-calendar-page">
        <section className="trip-calendar-state">
          <h1>Calendar unavailable</h1>
          <p>We couldn’t load this trip’s dates.</p>
          <Button
            onClick={() => {
              void tripQuery.refetch();
              void bookingsQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );
  if (!trip)
    return (
      <main className="trip-calendar-page">
        <section className="trip-calendar-state">
          <h1>Trip not found</h1>
          <Link className="ui-button ui-button-outline" to="/app/trips">
            Back to trips
          </Link>
        </section>
      </main>
    );

  const dayEvents = new Map(
    (trip.itinerary?.days ?? []).map((day, index) => [
      day.date,
      day.items.length
        ? day.items.map((item) => ({ title: item.title, type: "plan" }))
        : [{ title: `Day ${index + 1}`, type: "plan" }],
    ]),
  );
  const bookingEvents = new Map();
  (bookingsQuery.data ?? [])
    .filter((booking) => booking.tripId === tripId)
    .forEach((booking) => {
      bookingEvents.set(booking.date, [
        ...(bookingEvents.get(booking.date) ?? []),
        { title: booking.title, type: "booking" },
      ]);
    });
  const download = () => {
    const blob = new Blob([formatCalendarIcs(trip, bookingsQuery.data ?? [])], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${trip.title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}.ics`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const monthTitle = monthDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  return (
    <main className="trip-calendar-page">
      <header className="trip-calendar-header">
        <div>
          <Link to={`/app/trips/${tripId}`}>
            <ArrowLeft size={15} /> {trip.title}
          </Link>
          <h1>Calendar</h1>
          <p>
            {trip.origin.city} → {trip.destination.city} · {trip.departureDate}{" "}
            to {trip.returnDate}
          </p>
        </div>
        <Button variant="outline" onClick={download}>
          <Download size={15} /> Export .ics
        </Button>
      </header>
      <section
        className="trip-calendar-board"
        aria-label={`Trip calendar for ${monthTitle}`}
      >
        <header>
          <CalendarDays size={17} />
          <h2>{monthTitle}</h2>
          <span>
            {trip.itinerary?.days?.length ?? 0} planned days ·{" "}
            {
              (bookingsQuery.data ?? []).filter(
                (item) => item.tripId === tripId,
              ).length
            }{" "}
            bookings
          </span>
        </header>
        <div className="trip-calendar-weekdays" aria-hidden="true">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="trip-calendar-grid">
          {cells.map((date) => {
            const key = dateText(date);
            const items = [
              ...(dayEvents.get(key) ?? []),
              ...(bookingEvents.get(key) ?? []),
            ];
            const inMonth = date.getMonth() === monthDate.getMonth();
            return (
              <article
                key={key}
                className={`trip-calendar-cell ${inMonth ? "" : "is-outside"} ${items.length ? "has-events" : ""}`}
              >
                <time dateTime={key}>{date.getDate()}</time>
                {items.slice(0, 4).map((item, index) => (
                  <span
                    key={`${item.title}-${index}`}
                    className={
                      item.type === "booking" ? "is-booking" : "is-plan"
                    }
                    title={item.title}
                  >
                    {item.title}
                  </span>
                ))}
                {items.length > 4 && <small>+{items.length - 4} more</small>}
              </article>
            );
          })}
        </div>
        <footer>
          <span>
            <i className="trip-calendar-dot is-plan" /> Itinerary
          </span>
          <span>
            <i className="trip-calendar-dot is-booking" /> Booking
          </span>
        </footer>
      </section>
      {!trip.itinerary?.days?.length &&
        !(bookingsQuery.data ?? []).some((item) => item.tripId === tripId) && (
          <section className="trip-calendar-state">
            <CalendarDays size={22} />
            <h2>No dates added yet</h2>
            <p>Your planned days and bookings will appear here.</p>
            <Link
              className="ui-button ui-button-outline"
              to={`/app/trips/${tripId}/itinerary`}
            >
              Open itinerary
            </Link>
          </section>
        )}
    </main>
  );
}

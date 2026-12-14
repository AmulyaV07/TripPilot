// Lists trips and their bookings with mock-safe trip actions.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Archive,
  CalendarDays,
  ChevronDown,
  Copy,
  Ellipsis,
  MapPin,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import { describeFailure } from "../../lib/run/failures.js";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Skeleton } from "../ui/skeleton.jsx";

const tripTabs = ["trips", "bookings", "calendar"];
const tripCovers = new Map([
  ["goa", "goa"],
  ["panaji", "goa"],
  ["hampi", "hampi"],
  ["jaipur", "jaipur"],
  ["kochi", "kochi"],
  ["udaipur", "udaipur"],
  ["varanasi", "varanasi"],
  ["kyoto", "kyoto"],
  ["lisbon", "lisbon"],
]);

function groupAttempts(trips) {
  const groups = new Map();
  const newestFirst = [...trips].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  for (const trip of newestFirst) {
    const key = JSON.stringify(
      [
        trip.origin.city,
        trip.origin.country ?? "",
        trip.destination.city,
        trip.destination.country ?? "",
        trip.departureDate,
        trip.returnDate,
        trip.travelers,
      ].map((value) => String(value).trim().toLowerCase()),
    );
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(trip);
  }
  return Array.from(groups.values());
}

const formatDate = (date) =>
  date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : "Dates not set";
const currency = (amount, unit) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: unit,
    maximumFractionDigits: 0,
  }).format(amount ?? 0);

export function TripsList({ client = apiClient }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const tab = tripTabs.includes(requestedTab) ? requestedTab : "trips";
  const [bookedOnly, setBookedOnly] = useState(false);
  const [undo, setUndo] = useState(null);
  const [query, setQuery] = useState("");
  const [actionError, setActionError] = useState("");
  // Home and Chats send people here instead of a dead end.
  const navigate = useNavigate();
  const startPlan = () => navigate("/app/plan");
  const tripsQuery = useQuery({
    queryKey: ["trips"],
    queryFn: () => client.listTrips(),
  });
  const bookingsQuery = useQuery({
    queryKey: ["bookings"],
    queryFn: () => client.listBookings(),
  });
  const bookings = (bookingsQuery.data ?? []).filter((booking) => {
    const tripTitle =
      tripsQuery.data?.find((trip) => trip.id === booking.tripId)?.title ?? "";
    const matches = `${booking.title} ${tripTitle}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matches && (!bookedOnly || booking.status === "booked");
  });
  const filteredTrips = useMemo(
    () =>
      (tripsQuery.data ?? []).filter((trip) => {
        const matches = `${trip.title} ${trip.destination.city}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase());
        const hasBooking = (bookingsQuery.data ?? []).some(
          (booking) =>
            booking.tripId === trip.id && booking.status === "booked",
        );
        return matches && (!bookedOnly || hasBooking);
      }),
    [tripsQuery.data, bookingsQuery.data, query, bookedOnly],
  );
  const activeTrips = filteredTrips.filter((trip) => trip.status !== "failed");
  const attempts = groupAttempts(
    filteredTrips.filter((trip) => trip.status === "failed"),
  );
  const upcoming = activeTrips.filter((trip) => Boolean(trip.departureDate));
  const unscheduled = activeTrips.filter((trip) => !trip.departureDate);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["trips"] }),
      queryClient.invalidateQueries({ queryKey: ["chat-threads"] }),
      queryClient.invalidateQueries({
        queryKey: ["app-shell", "recent-chats"],
      }),
    ]);
  };
  const perform = async (action, errorText) => {
    setActionError("");
    try {
      await action();
      await refresh();
    } catch {
      setActionError(errorText);
    }
  };
  const updateTrip = (trip, change) =>
    perform(
      () =>
        client.updateTrip({
          ...trip,
          ...change,
          updatedAt: new Date().toISOString(),
        }),
      "Could not rename the trip. Try again.",
    );
  const openPlanner = (trip, keepDates = false) => {
    const params = new URLSearchParams({
      origin: trip.origin.city,
      destination: trip.destination.city,
      country: trip.destination.country ?? "",
      travelers: String(trip.travelers),
    });
    if (trip.currency === "INR") params.set("budget", String(trip.budget));
    if (keepDates) {
      if (trip.departureDate) params.set("departure", trip.departureDate);
      if (trip.returnDate) params.set("return", trip.returnDate);
    }
    navigate(`/app/plan?${params}`);
  };
  const archive = (trip) =>
    perform(async () => {
      await client.archiveTrip(trip.id);
      setUndo(trip);
    }, "Could not hide the trip. Try again.");
  const restore = () => {
    if (!undo) return;
    void perform(async () => {
      await client.restoreTrip(undo);
      setUndo(null);
    }, "Could not restore the trip. Try again.");
  };

  if (tripsQuery.isPending || bookingsQuery.isPending)
    return (
      <main className="trips-page">
        <header>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </header>
        <div className="trips-grid">
          {[1, 2, 3].map((item) => (
            <Skeleton className="trip-list-skeleton" key={item} />
          ))}
        </div>
      </main>
    );
  if (tripsQuery.isError || bookingsQuery.isError)
    return (
      <main className="trips-page">
        <section className="trip-list-state">
          <h1>Trips aren’t available right now</h1>
          <p>There was a problem loading your plans.</p>
          <Button
            onClick={() => {
              void tripsQuery.refetch();
              void bookingsQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );

  return (
    <main className="trips-page">
      <header className="trips-page-heading">
        <div>
          <h1>Trips</h1>
        </div>
        <Button onClick={startPlan}>
          <Plus size={16} /> Plan a trip
        </Button>
      </header>
      <div className="trips-toolbar">
        <div className="trips-tabs" role="tablist" aria-label="Trip views">
          {[
            ["trips", "Trips"],
            ["bookings", "Bookings"],
            ["calendar", "Calendar"],
          ].map(([value, label]) => (
            <button
              role="tab"
              aria-selected={tab === value}
              className={tab === value ? "is-active" : ""}
              key={value}
              onClick={() =>
                setSearchParams(value === "trips" ? {} : { tab: value }, {
                  replace: true,
                })
              }
            >
              {label}
            </button>
          ))}
        </div>
        <label className="trips-search">
          <Search size={16} />
          <Input
            aria-label={tab === "bookings" ? "Search bookings" : "Search trips"}
            placeholder={
              tab === "bookings" ? "Search bookings" : "Search trips"
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="booked-only-toggle">
          <input
            type="checkbox"
            checked={bookedOnly}
            onChange={(event) => setBookedOnly(event.target.checked)}
          />{" "}
          Show only booked
        </label>
      </div>
      {actionError ? <p role="alert">{actionError}</p> : null}
      {undo && (
        <div className="trip-undo-toast" role="status">
          <span>Trip hidden in this browser</span>
          <Button variant="outline" onClick={restore}>
            <RotateCcw size={14} /> Undo
          </Button>
          <button
            className="trip-undo-dismiss"
            aria-label="Dismiss undo message"
            onClick={() => setUndo(null)}
          >
            ×
          </button>
        </div>
      )}
      {tab === "trips" && (
        <>
          <section className="trip-list-section">
            <div className="trip-list-section-title">
              <h2>Upcoming</h2>
              <span>{upcoming.length}</span>
            </div>
            {upcoming.length ? (
              <div className="trips-grid">
                {upcoming.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    onRename={(title) => updateTrip(trip, { title })}
                    onDuplicate={() => openPlanner(trip)}
                    onArchive={() => archive(trip)}
                  />
                ))}
              </div>
            ) : (
              <EmptyTrips
                query={query}
                title={attempts.length ? "No upcoming plans yet" : undefined}
                body={
                  attempts.length
                    ? "Open Planning history to review or retry a previous attempt."
                    : undefined
                }
              />
            )}
          </section>
          <section className="trip-list-section">
            <div className="trip-list-section-title">
              <h2>Unscheduled</h2>
              <span>{unscheduled.length}</span>
            </div>
            {unscheduled.length ? (
              <div className="trips-grid">
                {unscheduled.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    onRename={(title) => updateTrip(trip, { title })}
                    onDuplicate={() => openPlanner(trip)}
                    onArchive={() => archive(trip)}
                  />
                ))}
              </div>
            ) : (
              <EmptyTrips
                title="No unscheduled trips"
                body="Trips without dates appear here."
              />
            )}
          </section>
          {attempts.length ? (
            <PlanningHistory
              groups={attempts}
              onEdit={(trip) => openPlanner(trip, true)}
            />
          ) : null}
        </>
      )}
      {tab === "bookings" && (
        <section className="trip-list-section">
          <div className="trip-list-section-title">
            <h2>Bookings</h2>
            <span>{bookings.length}</span>
          </div>
          {bookings.length ? (
            <div className="trip-booking-list">
              {bookings.map((booking) => (
                <article key={booking.id}>
                  <span className="trip-booking-icon">
                    <CalendarDays size={18} />
                  </span>
                  <div>
                    <strong>{booking.title}</strong>
                    <small>
                      {formatDate(booking.date)} · {booking.type}
                    </small>
                  </div>
                  <span className={`trip-booking-status is-${booking.status}`}>
                    {booking.status}
                  </span>
                  <strong>{currency(booking.cost, booking.currency)}</strong>
                </article>
              ))}
            </div>
          ) : (
            <EmptyTrips
              title={
                query || bookedOnly ? "No matching bookings" : "No bookings yet"
              }
              body={
                query || bookedOnly
                  ? "Clear a filter to see more bookings."
                  : "Bookings you add to a trip appear here."
              }
            />
          )}
        </section>
      )}
      {tab === "calendar" && (
        <section className="trip-list-section">
          <div className="trip-list-section-title">
            <h2>Trip calendar</h2>
            <span>{upcoming.length}</span>
          </div>
          {upcoming.length ? (
            <div className="trip-calendar-list">
              {upcoming.map((trip) => (
                <Link key={trip.id} to={`/app/trips/${trip.id}/calendar`}>
                  <time>
                    {formatDate(trip.departureDate)}
                    <span>
                      {trip.returnDate
                        ? ` – ${formatDate(trip.returnDate)}`
                        : ""}
                    </span>
                  </time>
                  <span>
                    <strong>{trip.title}</strong>
                    <small>
                      {trip.origin.city} → {trip.destination.city}
                    </small>
                  </span>
                  <CalendarDays size={18} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyTrips
              title="Your calendar is clear"
              body="Add dates to a trip to see it here."
            />
          )}
        </section>
      )}
    </main>
  );
}

function TripCard({ trip, onRename, onDuplicate, onArchive }) {
  const cover = tripCovers.get(trip.destination.city.trim().toLowerCase());
  return (
    <article className="trip-list-card">
      <Link
        className={`trip-list-card-cover${cover ? "" : " trip-list-card-cover-empty"}`}
        to={`/app/trips/${trip.id}`}
        style={
          cover
            ? { backgroundImage: `url(/images/landing/guide-${cover}.webp)` }
            : undefined
        }
        aria-label={`Open ${trip.title}`}
      >
        {cover ? null : <MapPin aria-hidden="true" size={32} />}
        <span>{trip.status === "ready" ? "Plan ready" : "Planning"}</span>
      </Link>
      <div className="trip-list-card-body">
        <div className="trip-list-card-top">
          <Input
            aria-label={`Rename ${trip.title}`}
            maxLength={100}
            defaultValue={trip.title}
            key={trip.title}
            onBlur={(event) => {
              const title = event.target.value.trim();
              if (title && title !== trip.title) onRename(title);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
          <details className="trip-card-menu">
            <summary aria-label={`Actions for ${trip.title}`}>
              <Ellipsis size={19} />
            </summary>
            <div>
              <button onClick={() => onDuplicate()}>
                <Copy size={14} /> Plan a similar trip
              </button>
              <button onClick={() => onArchive()}>
                <Archive size={14} /> Hide from list
              </button>
            </div>
          </details>
        </div>
        <p>
          <MapPin size={14} /> {trip.origin.city} <span>→</span>{" "}
          {trip.destination.city}
        </p>
        <footer>
          <span>
            {formatDate(trip.departureDate)}
            {trip.returnDate ? ` – ${formatDate(trip.returnDate)}` : ""}
          </span>
          <strong>{currency(trip.budget, trip.currency)}</strong>
        </footer>
      </div>
    </article>
  );
}

function PlanningHistory({ groups, onEdit }) {
  return (
    <details className="trip-planning-history">
      <summary>
        Planning history <ChevronDown aria-hidden="true" size={17} />
      </summary>
      <ul className="trip-planning-history-list">
        {groups.map(([latest, ...earlier]) => (
          <li className="trip-planning-history-row" key={latest.id}>
            <div>
              <h3>
                {latest.origin.city} → {latest.destination.city}
              </h3>
              <p>
                {formatDate(latest.departureDate)} –{" "}
                {formatDate(latest.returnDate)} ·{" "}
                {currency(latest.budget, latest.currency)} budget
              </p>
              <p>{describeFailure(latest.failure).title}</p>
              <details className="trip-planning-history-attempts">
                <summary>
                  {earlier.length + 1} {earlier.length ? "attempts" : "attempt"}
                </summary>
                <ul>
                  {[latest, ...earlier].map((attempt) => (
                    <li key={attempt.id}>
                      <Link to={`/app/trips/${encodeURIComponent(attempt.id)}`}>
                        {new Date(attempt.updatedAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}{" "}
                        · {currency(attempt.budget, attempt.currency)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
            <Button onClick={() => onEdit(latest)} variant="outline">
              Edit trip details
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}

function EmptyTrips({
  title = "No trips found",
  body = "Try a different search or plan a new trip.",
  query = "",
}) {
  const navigate = useNavigate();
  return (
    <div className="trip-list-empty">
      <MapPin size={22} />
      <h3>{query ? "No matching trips" : title}</h3>
      <p>{query ? "Try another destination or trip name." : body}</p>
      <Button variant="outline" onClick={() => navigate("/app/plan")}>
        Start planning
      </Button>
    </div>
  );
}

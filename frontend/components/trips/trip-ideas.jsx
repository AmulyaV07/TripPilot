// Groups saved places and researched suggestions for adding to a trip plan.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Check, Compass, MapPin, Plus, Sparkles } from "lucide-react";
import { apiClient } from "../../lib/api/index.js";
import { Button } from "../ui/button.jsx";
import { Skeleton } from "../ui/skeleton.jsx";

const typeLabels = {
  stay: "Stays",
  attraction: "Experiences",
  restaurant: "Eats",
  transport: "Transport",
  event: "Events",
};
export default function TripIdeasPage({ client = apiClient }) {
  const { tripId = "" } = useParams();
  const queryClient = useQueryClient();
  const [activeType, setActiveType] = useState("all");
  const [activeDay, setActiveDay] = useState(0);
  const [addedIds, setAddedIds] = useState([]);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const tripQuery = useQuery({
    queryKey: ["trips", tripId],
    queryFn: () => client.getTrip(tripId),
    enabled: Boolean(tripId),
  });
  const savedQuery = useQuery({
    queryKey: ["saved"],
    queryFn: () => client.listSaved(),
  });
  const discoveriesQuery = useQuery({
    queryKey: ["discoveries", tripId],
    queryFn: () => client.listDiscoveries(tripQuery.data),
    enabled: Boolean(tripQuery.data),
  });
  const ideas = useMemo(() => {
    const saved = (savedQuery.data ?? []).map((place) => ({
      ...place,
      isSaved: true,
    }));
    const ids = new Set(saved.map((place) => place.id));
    return [
      ...saved,
      ...(discoveriesQuery.data ?? []).filter((place) => !ids.has(place.id)),
    ];
  }, [savedQuery.data, discoveriesQuery.data]);
  const types = useMemo(
    () => [...new Set(ideas.map((place) => place.type))],
    [ideas],
  );
  const visibleIdeas =
    activeType === "all"
      ? ideas
      : ideas.filter((place) => place.type === activeType);
  const ideaGroups = (activeType === "all" ? types : [activeType])
    .map((type) => ({
      type,
      places: visibleIdeas.filter((place) => place.type === type),
    }))
    .filter((group) => group.places.length > 0);
  const loading =
    tripQuery.isPending || savedQuery.isPending || discoveriesQuery.isLoading;
  const failed =
    tripQuery.isError || savedQuery.isError || discoveriesQuery.isError;

  const addToItinerary = async (place) => {
    const trip = tripQuery.data;
    if (!trip || saving) return;
    setSaveError("");
    setSaving(true);
    const days = [...(trip.itinerary?.days ?? [])];
    if (!days.length) days.push({ date: trip.departureDate, items: [] });
    const dayIndex = Math.min(activeDay, days.length - 1);
    const item = {
      id: globalThis.crypto?.randomUUID?.() ?? `idea-${Date.now()}`,
      title: place.name,
      entityIds: [place.id],
      estimatedCost: 0,
      costUnestimated: true,
    };
    days[dayIndex] = {
      ...days[dayIndex],
      items: [...days[dayIndex].items, item],
    };
    const itinerary = {
      currency: trip.currency,
      days,
      estimatedTotal: trip.itinerary?.estimatedTotal ?? 0,
    };
    try {
      await client.updateTrip({
        ...trip,
        itinerary,
        placeIds: [...new Set([...trip.placeIds, place.id])],
        updatedAt: new Date().toISOString(),
      });
      setAddedIds((current) => [...current, place.id]);
      await queryClient.invalidateQueries({ queryKey: ["trips", tripId] });
    } catch {
      setSaveError("This idea could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <main className="trip-ideas-page">
        <Skeleton className="h-10 w-56" />
        <div className="trip-ideas-grid">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="trip-idea-skeleton" />
          ))}
        </div>
      </main>
    );
  if (failed)
    return (
      <main className="trip-ideas-page">
        <section className="trip-ideas-state">
          <h1>Ideas aren’t available</h1>
          <p>We couldn’t load the places for this trip.</p>
          <Button
            onClick={() => {
              void tripQuery.refetch();
              void savedQuery.refetch();
              void discoveriesQuery.refetch();
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );
  if (!tripQuery.data)
    return (
      <main className="trip-ideas-page">
        <section className="trip-ideas-state">
          <h1>Trip not found</h1>
          <Link className="ui-button ui-button-outline" to="/app/trips">
            Back to trips
          </Link>
        </section>
      </main>
    );

  return (
    <main className="trip-ideas-page">
      <header className="trip-ideas-header">
        <div>
          <Link to={`/app/trips/${tripId}`} className="trip-ideas-back">
            ← {tripQuery.data.title}
          </Link>
          <span className="trip-eyebrow">
            IDEAS FOR {tripQuery.data.destination.city.toLocaleUpperCase()}
          </span>
          <h1>Good places for your trip</h1>
          <p>Saved ideas and local suggestions, ready to add to a day.</p>
        </div>
        <div className="trip-ideas-header-icon">
          <Sparkles size={20} />
        </div>
      </header>
      <div
        className="trip-ideas-filters"
        role="tablist"
        aria-label="Place types"
      >
        <button
          role="tab"
          aria-selected={activeType === "all"}
          className={activeType === "all" ? "is-active" : ""}
          onClick={() => setActiveType("all")}
        >
          All places <span>{ideas.length}</span>
        </button>
        {types.map((type) => (
          <button
            role="tab"
            aria-selected={activeType === type}
            className={activeType === type ? "is-active" : ""}
            key={type}
            onClick={() => setActiveType(type)}
          >
            {typeLabels[type] ?? type}
            <span>{ideas.filter((place) => place.type === type).length}</span>
          </button>
        ))}
      </div>
      <section className="trip-ideas-section">
        <div className="trip-ideas-section-heading">
          <div>
            <span className="trip-eyebrow">CURATED FOR YOUR PLAN</span>
            <h2>Places to consider</h2>
          </div>
          <label>
            Day
            <select
              aria-label="Add to day"
              value={activeDay}
              onChange={(event) => setActiveDay(Number(event.target.value))}
            >
              {tripQuery.data.itinerary?.days?.map((day, index) => (
                <option key={day.date} value={index}>
                  Day {index + 1}
                </option>
              )) ?? <option value={0}>Day 1</option>}
            </select>
          </label>
        </div>
        {ideaGroups.length ? (
          <div className="trip-ideas-groups">
            {saveError ? <p role="alert">{saveError}</p> : null}
            {ideaGroups.map((group) => (
              <section className="trip-ideas-group" key={group.type}>
                {activeType === "all" && (
                  <h3>{typeLabels[group.type] ?? group.type}</h3>
                )}
                <div className="trip-ideas-grid">
                  {group.places.map((place) => (
                    <IdeaCard
                      key={place.id}
                      place={place}
                      trip={tripQuery.data}
                      isAdded={
                        addedIds.includes(place.id) ||
                        tripQuery.data.itinerary?.days.some((day) =>
                          day.items.some((item) =>
                            item.entityIds.includes(place.id),
                          ),
                        )
                      }
                      onAdd={() => void addToItinerary(place)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="trip-ideas-state">
            <Compass size={24} />
            <h2>No ideas in this category</h2>
            <p>Try another type to find something for this trip.</p>
            <Button variant="outline" onClick={() => setActiveType("all")}>
              Show all ideas
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}

function IdeaCard({ place, trip, isAdded, onAdd, saving }) {
  return (
    <article className="trip-idea-card">
      {place.image ? <img src={place.image} alt="" /> : null}
      <div className="trip-idea-card-body">
        <span className="trip-idea-type">
          {typeLabels[place.type] ?? place.type}
        </span>
        <h3>{place.name}</h3>
        <p>
          <MapPin size={13} />{" "}
          {place.isSaved ? "Saved place" : trip.destination.city}
        </p>
        {place.description ? <p>{place.description}</p> : null}
        {place.sourceUrl ? (
          <a href={place.sourceUrl} target="_blank" rel="noreferrer">
            {place.source ?? "Place source"}
          </a>
        ) : place.source ? (
          <small>{place.source}</small>
        ) : null}
        <footer>
          <span>Cost to confirm</span>
          <Button
            variant={isAdded ? "secondary" : "outline"}
            disabled={isAdded || saving}
            onClick={onAdd}
          >
            {isAdded ? (
              <>
                <Check size={14} /> Added
              </>
            ) : (
              <>
                <Plus size={14} /> Add to itinerary
              </>
            )}
          </Button>
        </footer>
      </div>
    </article>
  );
}

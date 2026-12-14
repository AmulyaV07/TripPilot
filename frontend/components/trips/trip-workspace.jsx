// Coordinates a trip's streamed plan, map, itinerary, and saved state.
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  ExternalLink,
  CircleAlert,
  CloudSun,
  GripVertical,
  Heart,
  Layers,
  MapPin,
  RotateCcw,
  Share2,
  Sparkles,
} from "lucide-react";
import { apiClient, demoMode } from "../../lib/api/index.js";
import {
  useTrip,
  useUpdateTrip,
  useSavedPlaces,
  useSavePlace,
} from "../../lib/api/queries.js";
import { useRun } from "../../lib/run/use-run.js";
import { savedRunState } from "../../lib/run/reducer.js";
import {
  itineraryCostLabel,
  itineraryTimeLabel,
} from "../../lib/itinerary-display.js";
import { describeFailure } from "../../lib/run/failures.js";
import { fixturePlaces } from "../../lib/mock/fixtures.js";
import { MODE_LABELS } from "../../lib/transport-modes.js";
import { RunProgress } from "../run-progress.jsx";
import { TransportModeIcon } from "./transport-mode-icon.jsx";
import "../../app/transport-modes.css";
import { Button } from "../ui/button.jsx";
import { WhyThisDrawer } from "./why-this-drawer.jsx";
import { TrustSummary } from "./trust-summary.jsx";
import TripEvents from "./trip-events.jsx";
import { TripForecast } from "./trip-forecast.jsx";
import { TripDining } from "./trip-dining.jsx";
import { ShareDialog } from "../sharing/share-dialog.jsx";
import { Input } from "../ui/input.jsx";

const LazyTripMap = lazy(() => import("./trip-map.jsx"));
const currency = (amount, unit = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: unit,
    maximumFractionDigits: 0,
  }).format(amount ?? 0);

const durationText = (minutes = 0) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`
    : `${minutes}m`;

export function reorderDayItems(trip, dayIndex, activeId, overId) {
  if (!trip?.itinerary?.days?.[dayIndex] || !overId || activeId === overId)
    return trip;
  const days = trip.itinerary.days.map((day, index) => {
    if (index !== dayIndex) return day;
    const from = day.items.findIndex((item) => item.id === activeId);
    const to = day.items.findIndex((item) => item.id === overId);
    return from < 0 || to < 0
      ? day
      : { ...day, items: arrayMove(day.items, from, to) };
  });
  const estimatedTotal = days
    .flatMap((day) => day.items)
    .reduce((sum, item) => sum + (item.estimatedCost ?? 0), 0);
  return { ...trip, itinerary: { ...trip.itinerary, days, estimatedTotal } };
}

export function runTrust(result) {
  const final = result?.final ?? result ?? {};
  const repairs = Array.isArray(final.repairs) ? final.repairs : [];
  const removedItems = repairs.filter(
    (entry) => entry.code === "UNKNOWN_ENTITY",
  );
  return { removed: removedItems.length, removedItems };
}

export function tripRunPresentation(state) {
  if (state.status === "partial") {
    const missing = state.result?.final?.missing ?? [];
    return {
      kind: "partial",
      label: missing.length
        ? `Partial plan: ${missing.join(", ")} unavailable.`
        : "Partial plan: some data was unavailable.",
    };
  }
  if (state.status === "failed")
    return {
      kind: "failed",
      label: describeFailure(state.failure).title,
    };
  if (state.status === "completed")
    return { kind: "complete", label: "Your itinerary is ready." };
  return {
    kind: "running",
    label: "I'm checking the details for your trip...",
  };
}

const tripSections = [
  ["ideas", "Ideas", "ideas"],
  ["itinerary", "Itinerary", "itinerary"],
  ["bookings", "Bookings", "bookings"],
  ["media", "Media", "media"],
  ["preferences", "Trip preferences", "preferences"],
  ["calendar", "Calendar & export", "calendar"],
];
const budgetLineLabels = {
  transport: "Transport",
  stay: "Stay",
  food: "Food",
  localTravel: "Local travel",
  entryFees: "Entry fees",
};

export function TripNavigationTiles({ tripId, counts = {} }) {
  return (
    <nav className="trip-navigation-tiles" aria-label="Trip sections">
      {tripSections.map(([key, label, path]) => (
        <Link key={key} to={`/app/trips/${tripId}/${path}`}>
          <span>{label}</span>
          {typeof counts[key] === "number" ? (
            <strong>{counts[key]}</strong>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}

function SortableItineraryItem({
  item,
  active,
  place,
  transport,
  onSelect,
  currencyCode,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };
  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`trip-stop-card ${active ? "is-active" : ""}`}
    >
      <button
        className="trip-stop-drag"
        aria-label={`Reorder ${item.title}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={17} />
      </button>
      <button className="trip-stop-content" onClick={onSelect}>
        <span className="trip-stop-time">{itineraryTimeLabel(item)}</span>
        <span className="trip-stop-name">
          {transport ? (
            <TransportModeIcon
              className="trip-stop-mode-icon"
              mode={transport.mode}
            />
          ) : null}
          {item.title}
        </span>
        <span className="trip-stop-meta">
          {item.type ?? (place?.type === "stay" ? "Stay" : "Experience")} ·{" "}
          {itineraryCostLabel(item, currencyCode)}
        </span>
      </button>
      <WhyThisDrawer item={item} place={place} transport={transport} />
    </article>
  );
}

export default function TripWorkspace() {
  const { tripId = "" } = useParams();
  return <TripWorkspaceContent key={tripId} tripId={tripId} />;
}

function TripWorkspaceContent({ tripId }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRunId = searchParams.get("runId");
  const scenario = searchParams.get("scenario") ?? "happy";
  const tripQuery = useTrip(tripId);
  const trip = tripQuery.data;
  const runId = demoMode ? requestedRunId : trip?.runId;
  const streamRunId = demoMode || trip?.runStatus === "running" ? runId : null;
  const updateTrip = useUpdateTrip();
  const savedQuery = useSavedPlaces();
  const savePlace = useSavePlace();
  const streamedRun = useRun(streamRunId, scenario);
  const [shareOpen, setShareOpen] = useState(false);
  const [activeDay, setActiveDay] = useState(0);
  const [activePlaceId, setActivePlaceId] = useState(null);
  const [view, setView] = useState("map");
  const [mapOpen, setMapOpen] = useState(true);
  // Bumped on every click so the same place can be revisited after panning.
  const [focusKey, setFocusKey] = useState(0);
  const [unmapped, setUnmapped] = useState(null);
  const mapPanel = useRef(null);
  const [mapScope, setMapScope] = useState("trip");
  const [eventsRequested, setEventsRequested] = useState(false);
  const [mapLayers, setMapLayers] = useState("street");
  const queryClient = useQueryClient();
  const entitiesQuery = useQuery({
    queryKey: ["trip-entities", tripId],
    queryFn: () => apiClient.getTripEntities(tripId),
    enabled: Boolean(trip) && (demoMode || trip.runStatus !== "running"),
    staleTime: 5 * 60_000,
  });
  const entities = entitiesQuery.data ?? null;
  const run = useMemo(
    () =>
      !demoMode &&
      trip?.runId &&
      trip.runStatus !== "running" &&
      entities?.stageRecords
        ? savedRunState(trip, entities.stageRecords)
        : streamedRun,
    [trip, entities, streamedRun],
  );
  useEffect(() => {
    if (
      !demoMode &&
      streamRunId &&
      streamedRun.runId === streamRunId &&
      ["completed", "partial", "failed"].includes(streamedRun.status)
    ) {
      void queryClient.invalidateQueries({
        queryKey: ["trips", tripId],
        exact: true,
      });
      void queryClient.invalidateQueries({
        queryKey: ["trip-entities", tripId],
        exact: true,
      });
    }
  }, [streamRunId, streamedRun.runId, streamedRun.status, tripId, queryClient]);
  const breakdown = entities?.breakdown ?? trip?.breakdown ?? null;
  const itinerary = demoMode
    ? (run.itinerary ?? trip?.itinerary)
    : (trip?.itinerary ?? run.itinerary);
  const days = useMemo(() => itinerary?.days ?? [], [itinerary]);
  const currentDay = days[activeDay] ?? { items: [], date: "" };
  const allPlaces = useMemo(() => {
    const source = entities?.places?.length
      ? entities.places
      : [...(demoMode ? fixturePlaces : []), ...(run.places ?? [])];
    return source.filter(
      (place, index, list) =>
        list.findIndex((entry) => entry.id === place.id) === index,
    );
  }, [entities, run.places]);
  const itineraryPlaces = useMemo(() => {
    const ids = days.flatMap((day) =>
      day.items.flatMap((item) => item.entityIds ?? []),
    );
    return ids
      .map((id) => allPlaces.find((place) => place.id === id))
      .filter(Boolean);
  }, [days, allPlaces]);
  const uniquePlaces = useMemo(
    () =>
      itineraryPlaces.filter(
        (place, index) =>
          itineraryPlaces.findIndex((entry) => entry.id === place.id) === index,
      ),
    [itineraryPlaces],
  );
  const mapPlaces = useMemo(() => {
    if (mapScope === "trip") return uniquePlaces;
    const ids = new Set(
      days[activeDay]?.items.flatMap((item) => item.entityIds ?? []),
    );
    return uniquePlaces.filter((place) => ids.has(place.id));
  }, [activeDay, days, mapScope, uniquePlaces]);
  const trust = runTrust(run.result ?? trip);
  const chosenTransport = breakdown?.selected?.transportId ?? null;
  const dayByPlace = useMemo(() => {
    const result = {};
    days.forEach((day, index) =>
      day.items.forEach((item) =>
        item.entityIds?.forEach((id) => {
          result[id] ??= index + 1;
        }),
      ),
    );
    return result;
  }, [days]);
  const selectMapPlace = useCallback(
    (id) => {
      setActivePlaceId(id);
      if (mapScope === "trip" && dayByPlace[id])
        setActiveDay(dayByPlace[id] - 1);
    },
    [dayByPlace, mapScope],
  );
  const showOnMap = useCallback((id) => {
    setUnmapped(null);
    setActivePlaceId(id);
    setMapOpen(true);
    setFocusKey((key) => key + 1);
    // On narrow screens the map sits in the other tab.
    if (window.matchMedia?.("(max-width: 1000px)").matches) {
      setView("places");
      requestAnimationFrame(() =>
        mapPanel.current?.scrollIntoView({ block: "start" }),
      );
    }
  }, []);
  const budgetTotal = breakdown?.budget ?? trip?.budget ?? 0;
  const budgetUsed = breakdown?.total ?? itinerary?.estimatedTotal ?? 0;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );
  const patchTrip = useCallback(
    (patch) =>
      updateTrip.mutate({
        ...trip,
        ...patch,
        updatedAt: new Date().toISOString(),
      }),
    [trip, updateTrip],
  );
  useEffect(() => {
    if (
      demoMode &&
      trip &&
      run.itinerary &&
      JSON.stringify(trip.itinerary) !== JSON.stringify(run.itinerary)
    ) {
      patchTrip({ itinerary: run.itinerary });
    }
  }, [run.itinerary, trip, patchTrip]);

  if (tripQuery.isLoading)
    return (
      <div className="trip-loading">
        <div className="trip-loading-skeleton" />
      </div>
    );
  if (tripQuery.isError)
    return (
      <section className="trip-not-found">
        <CircleAlert />
        <h1>Trip unavailable</h1>
        <Button onClick={() => void tripQuery.refetch()}>Try again</Button>
      </section>
    );
  if (!trip)
    return (
      <section className="trip-not-found">
        <CircleAlert />
        <h1>We couldn&apos;t find this trip</h1>
        <Button onClick={() => navigate("/app/trips")}>Back to trips</Button>
      </section>
    );

  const setTitle = (value) => {
    if (value.trim() && value !== trip.title)
      patchTrip({ title: value.trim() });
  };
  const handleDragEnd = ({ active, over }) => {
    if (!over) return;
    const updated = reorderDayItems(
      { ...trip, itinerary },
      activeDay,
      String(active.id),
      String(over.id),
    );
    patchTrip({ itinerary: updated.itinerary });
  };
  const toggleSave = (place) => {
    const saved = savedQuery.data?.some((item) => item.id === place.id);
    if (saved)
      void apiClient.removeSavedItem(place.id).then(() => savedQuery.refetch());
    else savePlace.mutate({ ...place, savedAt: new Date().toISOString() });
  };
  const retryRun = async () => {
    const next = await apiClient.startTrip(
      {
        origin: trip.origin,
        destination: trip.destination,
        departureDate: trip.departureDate,
        returnDate: trip.returnDate,
        travelers: trip.travelers,
        budget: trip.budget,
        currency: trip.currency,
      },
      scenario === "transport_down" ? "happy" : scenario,
    );
    await queryClient.invalidateQueries({ queryKey: ["trips"] });
    navigate(
      `/app/trips/${encodeURIComponent(next.tripId)}?runId=${encodeURIComponent(next.runId)}&scenario=${encodeURIComponent(next.scenario)}`,
      { replace: true },
    );
  };
  const editPlanUrl = `/app/plan?${new URLSearchParams({
    origin: trip.origin?.city ?? "",
    destination: trip.destination?.city ?? "",
    country: trip.destination?.country ?? "",
    departure: trip.departureDate,
    return: trip.returnDate,
    travelers: String(trip.travelers),
    budget: String(trip.budget),
  })}`;
  return (
    <main className="trip-workspace" aria-label="Trip workspace">
      <header className="trip-workspace-header">
        <Button
          variant="ghost"
          aria-label="Back to trips"
          onClick={() => navigate("/app/trips")}
        >
          <ArrowLeft size={18} />
        </Button>
        <div className="trip-title-wrap">
          <Input
            aria-label="Trip title"
            className="trip-title-input"
            defaultValue={trip.title}
            key={trip.title}
            onBlur={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
          <span>
            {trip.origin?.city ?? "Your place"}{" "}
            <span aria-hidden="true">→</span>{" "}
            {trip.destination?.city ?? "Destination"}
          </span>
          <span>
            {trip.departureDate} – {trip.returnDate} · {trip.travelers}{" "}
            travelers
          </span>
        </div>
        <div className="trip-header-actions">
          <Link className="ui-button ui-button-outline" to={editPlanUrl}>
            Edit &amp; replan
          </Link>
          <Button variant="outline" onClick={() => setShareOpen(true)}>
            <Share2 size={15} /> Share
          </Button>
        </div>
        <ShareDialog
          tripId={tripId}
          open={shareOpen}
          onOpenChange={setShareOpen}
        />
      </header>
      <TripNavigationTiles
        tripId={tripId}
        counts={{
          ideas: allPlaces.length,
          itinerary: days.reduce((total, day) => total + day.items.length, 0),
          calendar: days.length,
        }}
      />
      <div className="trip-disclosures">
        {days.length ? (
          <details>
            <summary>Weather and rain alerts</summary>
            <TripForecast
              trip={trip}
              days={entities?.weatherDays}
              source={entities?.weatherSource}
              forecastWindow={entities?.forecastWindow}
              loading={entitiesQuery.isLoading}
            />
          </details>
        ) : null}
        <details>
          <summary>Food and dining</summary>
          <TripDining
            city={trip.destination.city}
            dining={entities?.dining}
            breakdown={breakdown}
            loading={entitiesQuery.isLoading || run.status === "running"}
          />
        </details>
        {entities?.mappedStays?.length ? (
          <details>
            <summary>Accommodation</summary>
            <section className="trip-events" aria-label="Mapped accommodation">
              <p className="trip-events-note">
                Check room rates and availability with the property. The trip
                estimate excludes lodging.
              </p>
              <ul className="trip-events-list">
                {entities.mappedStays.map((stay) => (
                  <li key={stay.id}>
                    <div>
                      <strong>{stay.name}</strong>
                      {stay.description ? (
                        <span>{stay.description}</span>
                      ) : null}
                    </div>
                    <a href={stay.sourceUrl} target="_blank" rel="noreferrer">
                      Map entry <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
              >
                {entities.mappedStays[0].source}
              </a>
            </section>
          </details>
        ) : null}
        {days.length ? (
          <details
            onToggle={(event) => {
              if (event.currentTarget.open) setEventsRequested(true);
            }}
          >
            <summary>Local events</summary>
            {eventsRequested ? (
              <TripEvents
                tripId={tripId}
                city={trip.destination.city}
                from={days[0].date}
                to={days.at(-1).date}
              />
            ) : null}
          </details>
        ) : null}
        {runId && !streamRunId ? (
          <details>
            <summary>Planning agents</summary>
            <TrustSummary
              verified={uniquePlaces.length}
              estimated={days.reduce(
                (total, day) => total + day.items.length,
                0,
              )}
              removed={trust.removed}
              removedItems={trust.removedItems}
            />
            {entitiesQuery.isError ? (
              <Button
                variant="outline"
                onClick={() => void entitiesQuery.refetch()}
              >
                Retry loading agent activity
              </Button>
            ) : entities ? (
              <RunProgress state={run} showAgentTrace compact />
            ) : (
              <p role="status">Loading agent activity…</p>
            )}
          </details>
        ) : null}
      </div>
      <nav className="trip-mobile-tabs" aria-label="Trip panels">
        <button
          className={view === "places" ? "is-active" : ""}
          onClick={() => setView("places")}
        >
          <MapPin size={15} /> Places
        </button>
        <button
          className={view === "map" ? "is-active" : ""}
          onClick={() => setView("map")}
        >
          <MapPin size={15} /> Itinerary
        </button>
      </nav>
      <div className="trip-workspace-grid">
        <section
          className={`trip-chat-panel ${view === "map" ? "is-mobile-hidden" : ""}`}
          aria-label="Trip places"
        >
          <div className="trip-chat-scroll">
            <div className="trip-map-panel" ref={mapPanel}>
              <div className="trip-map-toolbar">
                <Button
                  variant="outline"
                  aria-expanded={mapOpen}
                  onClick={() => setMapOpen(!mapOpen)}
                >
                  <MapPin size={16} /> {mapOpen ? "Hide map" : "Show map"}
                </Button>
                {mapOpen ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setMapLayers(
                        mapLayers === "street" ? "satellite" : "street",
                      )
                    }
                  >
                    <Layers size={15} />{" "}
                    {mapLayers === "street" ? "Satellite view" : "Street map"}
                  </Button>
                ) : null}
              </div>
              {mapOpen ? (
                <>
                  <div className="trip-map-controls">
                    <div
                      className="trip-map-scope"
                      role="group"
                      aria-label="Map stop filter"
                    >
                      <Button
                        variant={mapScope === "trip" ? "secondary" : "outline"}
                        aria-pressed={mapScope === "trip"}
                        onClick={() => setMapScope("trip")}
                      >
                        All stops
                      </Button>
                      <Button
                        variant={mapScope === "day" ? "secondary" : "outline"}
                        aria-pressed={mapScope === "day"}
                        onClick={() => setMapScope("day")}
                      >
                        Day {activeDay + 1}
                      </Button>
                    </div>
                    <label className="trip-map-picker">
                      <span className="sr-only">Find a mapped stop</span>
                      <select
                        value={
                          mapPlaces.some((place) => place.id === activePlaceId)
                            ? activePlaceId
                            : ""
                        }
                        disabled={!mapPlaces.length}
                        onChange={(event) =>
                          selectMapPlace(event.target.value || null)
                        }
                      >
                        <option value="">Find a mapped stop</option>
                        {mapPlaces.map((place) => (
                          <option key={place.id} value={place.id}>
                            {place.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="trip-map-frame">
                    <Suspense
                      fallback={
                        <div className="trip-map-loading">Loading map…</div>
                      }
                    >
                      <LazyTripMap
                        places={mapPlaces}
                        activeId={activePlaceId}
                        onSelect={selectMapPlace}
                        dayByPlace={dayByPlace}
                        layers={mapLayers}
                        focusKey={focusKey}
                      />
                    </Suspense>
                  </div>
                </>
              ) : null}
              {unmapped ? (
                <p className="trip-map-note" role="status">
                  {unmapped.name ? (
                    <>
                      {unmapped.name} has no exact location.{" "}
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${unmapped.name} ${trip.destination?.city ?? ""}`)}`}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Search it on Google Maps
                      </a>
                    </>
                  ) : (
                    "That step is not a single place on the map."
                  )}
                </p>
              ) : null}
            </div>
            <h2 className="trip-places-title">Places in your plan</h2>
            {streamRunId && (
              <div className="trip-chat-message is-assistant">
                <span className="trip-chat-avatar">
                  <Sparkles size={14} />
                </span>
                <div>
                  <p className="trip-run-intro">
                    {tripRunPresentation(run).label}
                  </p>
                  <RunProgress state={run} showAgentTrace demo={demoMode} />
                </div>
              </div>
            )}
            {(run.status === "partial" || trip.runStatus === "partial") && (
              <div className="trip-partial-banner">
                <CloudSun size={17} />
                <span>
                  {(run.result?.final?.missing ?? trip.missing ?? [])
                    .map(
                      (item) =>
                        ({
                          weather:
                            "Check the forecast for later days closer to departure.",
                          stays:
                            "This estimate excludes lodging. Check room rates with the property.",
                          attractions: "Add places you want to visit in Ideas.",
                          "transport options":
                            "Check transport schedules and prices before travel.",
                        })[item],
                    )
                    .filter(Boolean)
                    .join(" ")}{" "}
                  {run.result?.final?.plannerFallback ?? trip.plannerFallback}
                </span>
              </div>
            )}
            {!streamRunId && trip.status === "failed" && trip.failure ? (
              <div className="trip-failure-banner">
                <CircleAlert size={17} />
                <div>
                  <strong>{describeFailure(trip.failure).title}</strong>
                  <p>{describeFailure(trip.failure).change[0]}</p>
                  <Link to={editPlanUrl}>Edit &amp; replan</Link>
                </div>
              </div>
            ) : null}
            {streamRunId && run.status === "failed" && (
              <div className="trip-failure-banner">
                <CircleAlert size={17} />
                <div>
                  <Button onClick={retryRun}>
                    <RotateCcw size={15} /> Retry plan
                  </Button>
                </div>
              </div>
            )}
            {uniquePlaces.length > 0 && (
              <div className="trip-place-list">
                {uniquePlaces.map((place) => {
                  const saved = savedQuery.data?.some(
                    (item) => item.id === place.id,
                  );
                  return (
                    <article
                      className={`trip-place-card ${activePlaceId === place.id ? "is-active" : ""}`}
                      key={place.id}
                    >
                      <button
                        className="trip-place-select"
                        onClick={() => {
                          setMapScope("trip");
                          if (dayByPlace[place.id])
                            setActiveDay(dayByPlace[place.id] - 1);
                          showOnMap(place.id);
                        }}
                      >
                        {place.image ? (
                          <img
                            alt=""
                            className="trip-place-image"
                            loading="lazy"
                            src={place.image}
                          />
                        ) : (
                          <span className="trip-place-image trip-place-marker">
                            <MapPin aria-hidden="true" size={18} />
                          </span>
                        )}
                        <span>
                          <strong>{place.name}</strong>
                          <small>
                            {place.type === "stay" ? "Stay" : "Place to visit"}
                          </small>
                        </span>
                      </button>
                      <button
                        className={`trip-heart ${saved ? "is-saved" : ""}`}
                        aria-label={`${saved ? "Remove" : "Save"} ${place.name}`}
                        onClick={() => toggleSave(place)}
                      >
                        <Heart
                          size={16}
                          fill={saved ? "currentColor" : "none"}
                        />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
        <section
          className={`trip-plan-panel ${view === "places" ? "is-mobile-hidden" : ""}`}
          aria-label="Map and itinerary"
        >
          <div className="trip-itinerary-header">
            <div>
              <h2>Itinerary</h2>
            </div>
            <div className="trip-weather-chip">
              <CloudSun size={16} />
              <span>
                {(() => {
                  const day = entities?.weatherDays?.find(
                    ({ date }) => date === currentDay.date,
                  );
                  if (!day) {
                    const forecastEnd = entities?.forecastWindow?.to;
                    return forecastEnd && currentDay.date > forecastEnd
                      ? `Forecasts through ${forecastEnd}`
                      : "Check the forecast closer to departure";
                  }
                  return `${trip.destination?.city ?? "Trip"} · ${Math.round(day.maxC)}° / ${Math.round(day.minC)}° · ${day.summary} · ${entities.weatherSource === "fixtures" ? "sample weather" : (entities.weatherSource ?? "source unknown")}`;
                })()}
              </span>
            </div>
          </div>
          <div className="trip-day-tabs" role="tablist" aria-label="Trip days">
            {days.map((day, index) => (
              <button
                key={day.date}
                role="tab"
                aria-selected={activeDay === index}
                className={activeDay === index ? "is-active" : ""}
                onClick={() => setActiveDay(index)}
              >
                <span>Day {index + 1}</span>
                <small>
                  {new Date(`${day.date}T12:00:00`).toLocaleDateString(
                    "en-IN",
                    { month: "short", day: "numeric" },
                  )}
                </small>
              </button>
            ))}
          </div>
          <div className="trip-budget">
            <div>
              <span className="trip-eyebrow">Budget breakdown</span>
              <strong>
                {currency(budgetUsed, itinerary?.currency ?? trip.currency)}{" "}
                <small>of {currency(budgetTotal, trip.currency)}</small>
              </strong>
              {trip.missing?.includes("stays") ? (
                <p>Estimate excludes lodging.</p>
              ) : null}
              {breakdown?.lines ? (
                <ul className="trip-budget-lines">
                  {Object.entries(breakdown.lines).map(([key, value]) => (
                    <li key={key}>
                      <span>{budgetLineLabels[key] ?? key}</span>
                      <span>{currency(value, breakdown.currency)}</span>
                    </li>
                  ))}
                  <li>
                    <span>
                      Buffer ·{" "}
                      {Math.round(
                        (breakdown.assumptions?.bufferPercent ?? 0) * 100,
                      )}
                      %
                    </span>
                    <span>
                      {currency(breakdown.buffer, breakdown.currency)}
                    </span>
                  </li>
                </ul>
              ) : null}
            </div>
            <div className="trip-budget-track">
              <span
                style={{
                  width: `${Math.min(100, budgetTotal ? (budgetUsed / budgetTotal) * 100 : 0)}%`,
                }}
              />
            </div>
          </div>
          {entities?.transport?.length ? (
            <section
              aria-label="Getting there"
              className="trip-transport-compare"
            >
              <div className="trip-transport-head">
                <h3>Getting there</h3>
                <span>Prices are estimates, not quotes</span>
              </div>
              <div className="trip-transport-cards">
                {entities.transport.map((option) => (
                  <article
                    className={`trip-transport-card ${
                      option.id === chosenTransport ? "is-chosen" : ""
                    }`}
                    key={option.id}
                  >
                    <header>
                      <TransportModeIcon mode={option.mode} />
                      <strong>{MODE_LABELS[option.mode] ?? option.mode}</strong>
                      {option.id === chosenTransport ? (
                        <em>In your plan</em>
                      ) : null}
                    </header>
                    <p>{option.name}</p>
                    <div>
                      <span>{durationText(option.durationMinutes)}</span>
                      <span>
                        {currency(
                          option.pricePerTraveler * (trip.travelers ?? 1),
                          option.currency,
                        )}
                      </span>
                    </div>
                    <footer>
                      <span className="trip-transport-estimate">Estimated</span>
                      <small>{option.source}</small>
                    </footer>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <SortableContext
              items={currentDay.items.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="trip-stop-list">
                {currentDay.items.map((item) => {
                  const place = item.entityIds
                    ?.map((id) =>
                      allPlaces.find((candidate) => candidate.id === id),
                    )
                    .find(Boolean);
                  const transport = entities?.transport?.find((option) =>
                    item.entityIds?.includes(option.id),
                  );
                  return (
                    <SortableItineraryItem
                      key={item.id}
                      item={item}
                      place={place}
                      transport={transport}
                      active={place?.id === activePlaceId}
                      onSelect={() => {
                        if (place && dayByPlace[place.id]) showOnMap(place.id);
                        else {
                          const stay = entities?.stays?.find((entry) =>
                            item.entityIds?.includes(entry.id),
                          );
                          setUnmapped({ name: place?.name ?? stay?.name });
                        }
                      }}
                      currencyCode={itinerary?.currency ?? trip.currency}
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
          {!days.length && (
            <div className="trip-empty-plan">
              <Sparkles size={18} />
              <span>
                Your itinerary will appear here as the planner finishes.
              </span>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

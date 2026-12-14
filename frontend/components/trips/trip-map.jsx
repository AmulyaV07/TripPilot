// Renders the selected itinerary stops on a Leaflet map over Esri basemaps.
import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Esri basemaps. A free ArcGIS Location Platform key switches to the keyed host.
const apiKey = import.meta.env.VITE_ARCGIS_API_KEY;
const esriTiles = (service) =>
  apiKey
    ? `https://ibasemaps-api.arcgis.com/arcgis/rest/services/${service}/MapServer/tile/{z}/{y}/{x}?token=${encodeURIComponent(apiKey)}`
    : `https://services.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`;
const BASEMAPS = {
  street: {
    services: ["World_Street_Map"],
    attribution: "Powered by Esri · Esri, HERE, Garmin and data contributors",
    maxNativeZoom: 18,
  },
  dark: {
    services: [
      "Canvas/World_Dark_Gray_Base",
      "Canvas/World_Dark_Gray_Reference",
    ],
    attribution: "Powered by Esri · Esri, HERE, Garmin and data contributors",
    maxNativeZoom: 16,
  },
  satellite: {
    services: ["World_Imagery"],
    attribution: "Powered by Esri · Esri, Maxar, Earthstar Geographics",
    maxNativeZoom: 18,
  },
};

// Built with DOM nodes so place text is never parsed as HTML.
function popupFor(place) {
  const root = document.createElement("div");
  const line = (tag, text) => {
    if (!text) return;
    const node = document.createElement(tag);
    node.textContent = text;
    root.append(node);
  };
  line("strong", place.name);
  line("p", place.description ?? place.category);
  line("small", place.source);
  if (place.sourceUrl?.startsWith("https://")) {
    const link = document.createElement("a");
    link.href = place.sourceUrl;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Read more";
    root.append(link);
  }
  return root;
}

const markerIcon = (number, active) =>
  L.divIcon({
    className: "trip-map-marker-wrap",
    html: `<span aria-hidden="true" class="trip-map-marker${active ? " is-active" : ""}">${number}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

function fitStops(map, stops) {
  const positions = stops.map(({ lat, lng }) => [lat, lng]);
  if (!positions.length) return;
  if (positions.length === 1) {
    map.setView(positions[0], 15, { animate: false });
    return;
  }
  map.fitBounds(positions, { padding: [35, 35], maxZoom: 15, animate: false });
}

export default function TripMap(props) {
  const stops = useMemo(
    () =>
      props.places.filter(
        ({ lat, lng }) =>
          Number.isFinite(lat) &&
          Math.abs(lat) <= 90 &&
          Number.isFinite(lng) &&
          Math.abs(lng) <= 180,
      ),
    [props.places],
  );
  if (!stops.length) {
    return (
      <p className="trip-map-empty">
        No mapped stops for this view. Choose all stops or add a place.
      </p>
    );
  }
  return <MapCanvas {...props} stops={stops} />;
}

function MapCanvas({
  stops,
  activeId,
  onSelect,
  dayByPlace,
  layers,
  focusKey,
}) {
  const container = useRef(null);
  const map = useRef(null);
  const markers = useRef(new Map());
  const [tilesUnavailable, setTilesUnavailable] = useState(false);
  const selected = stops.find((place) => place.id === activeId);

  useEffect(() => {
    const instance = L.map(container.current, {
      scrollWheelZoom: false,
      maxZoom: 19,
    });
    map.current = instance;
    let hidden = !container.current.offsetWidth;
    const observer = new ResizeObserver(() => {
      instance.invalidateSize({ pan: false });
      // A map first drawn in a hidden tab has to be refitted when shown.
      if (hidden && container.current?.offsetWidth) {
        hidden = false;
        instance.fire("shown");
      }
    });
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      instance.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const basemap = BASEMAPS[layers] ?? BASEMAPS.dark;
    const tiles = basemap.services.map((service) => {
      const layer = L.tileLayer(esriTiles(service), {
        attribution: basemap.attribution,
        maxZoom: 19,
        maxNativeZoom: basemap.maxNativeZoom,
        updateWhenIdle: true,
        keepBuffer: 1,
      });
      layer.on("tileerror", () => setTilesUnavailable(true));
      layer.on("tileload", () => setTilesUnavailable(false));
      return layer.addTo(map.current);
    });
    return () => {
      tiles.forEach((layer) => layer.remove());
    };
  }, [layers]);

  useEffect(() => {
    const registry = markers.current;
    for (const [index, place] of stops.entries()) {
      const number = dayByPlace[place.id] ?? index + 1;
      const marker = L.marker([place.lat, place.lng], {
        icon: markerIcon(number, false),
        title: place.name,
        alt: place.name,
      }).addTo(map.current);
      marker.bindPopup(popupFor(place));
      marker.on("click", () => onSelect(place.id));
      registry.set(place.id, { marker, number, name: place.name });
    }
    fitStops(map.current, stops);
    const instance = map.current;
    const refit = () => fitStops(instance, stops);
    instance.on("shown", refit);
    registry.forEach(({ marker, name }) =>
      marker.getElement()?.setAttribute("aria-label", name),
    );
    return () => {
      instance.off("shown", refit);
      registry.forEach(({ marker }) => {
        marker.off().remove();
      });
      registry.clear();
    };
  }, [stops, dayByPlace, onSelect]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    for (const [id, { marker, number }] of markers.current) {
      marker.setIcon(markerIcon(number, id === activeId));
    }
    if (selected) {
      instance.setView(
        [selected.lat, selected.lng],
        Math.max(instance.getZoom() ?? 0, 15),
        { animate: false },
      );
      markers.current.get(selected.id)?.marker.openPopup();
    }
  }, [activeId, selected, stops, dayByPlace, onSelect, focusKey]);

  return (
    <div className="trip-map-canvas">
      <div
        ref={container}
        className="trip-map-canvas"
        aria-label="Trip map"
        role="region"
      />
      <button
        className="trip-map-fit"
        type="button"
        onClick={() => {
          if (map.current) fitStops(map.current, stops);
        }}
      >
        Fit stops
      </button>
      {tilesUnavailable ? (
        <p className="trip-map-status" role="status">
          The map background did not load. You can still select the stops.
        </p>
      ) : null}
    </div>
  );
}

// Drawer explaining why a stop was chosen.
import { useDeveloperDetails } from "../../lib/settings/developer-details.js";
import { MODE_LABELS } from "../../lib/transport-modes.js";
import { Drawer } from "../ui/drawer.jsx";

export function WhyThisDrawer({ item, place, transport }) {
  const { showDeveloperDetails } = useDeveloperDetails();
  return (
    <Drawer title="Why this?" trigger="Why this?">
      <dl className="why-this-list">
        <dt>Stop</dt>
        <dd>{item?.title}</dd>
        {transport ? (
          <>
            <dt>Mode</dt>
            <dd>{MODE_LABELS[transport.mode] ?? transport.mode}</dd>
            <dt>Price from</dt>
            <dd>
              {transport.source}
              {transport.priceIsEstimate ? " · estimate, not a quote" : ""}
            </dd>
          </>
        ) : null}
        <dt>Source</dt>
        <dd>
          {place?.sourceUrl ? (
            <a href={place.sourceUrl} target="_blank" rel="noreferrer">
              {place.source}
            </a>
          ) : (
            (place?.source ?? "TripPilot itinerary data")
          )}
        </dd>
        {showDeveloperDetails && (
          <>
            <dt>Fetched at</dt>
            <dd>{place?.fetchedAt ?? "—"}</dd>
            <dt>Entity ID</dt>
            <dd>{place?.id ?? item?.id}</dd>
            <dt>Checks passed</dt>
            <dd>{(place?.checks ?? []).join(", ") || "—"}</dd>
            <dt>Confidence</dt>
            <dd>{place?.confidence ?? "medium"}</dd>
          </>
        )}
      </dl>
    </Drawer>
  );
}

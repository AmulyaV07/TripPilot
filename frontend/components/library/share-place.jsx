// Shares one place through the device share sheet, or copies it.
import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "../ui/button.jsx";

export const placeLink = (place) =>
  place.sourceUrl ??
  `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;

export function SharePlace({ place }) {
  const [status, setStatus] = useState("");
  const share = async () => {
    const url = placeLink(place);
    try {
      if (navigator.share) {
        await navigator.share({ title: place.name, text: place.name, url });
        setStatus("");
      } else {
        await navigator.clipboard.writeText(`${place.name} — ${url}`);
        setStatus("Link copied");
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error?.name !== "AbortError") setStatus(url);
    }
  };
  return (
    <>
      <Button
        aria-label={`Share ${place.name}`}
        onClick={() => void share()}
        variant="ghost"
      >
        <Share2 aria-hidden="true" />
      </Button>
      {status ? (
        <span className="library-muted" role="status">
          {status}
        </span>
      ) : null}
    </>
  );
}

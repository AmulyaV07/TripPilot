// Drawer with provider handoff details for an itinerary item.
import { useState } from "react";
import { Drawer } from "../ui/drawer.jsx";
import { Button } from "../ui/button.jsx";

export function BookingHandoffDrawer({ item }) {
  const [open, setOpen] = useState(false);
  if (!item) return null;
  const providerUrl = "https://example.com/provider";
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Book
      </Button>
      {open && (
        <Drawer title={item.title} defaultOpen>
          <p>Provider details for {item.title}.</p>
          <p className="booking-indicative">
            Prices and availability are indicative estimates. Confirm details
            with the provider before booking.
          </p>
          <p>Estimated cost: {item.estimatedCost}</p>
          <p className="booking-indicative">
            This opens the provider&apos;s own website in a new tab. That site
            sets its own prices, availability and terms, and TripPilot does not
            take a payment or make the booking for you.
          </p>
          <a
            className="ui-button ui-button-primary"
            href={providerUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open provider (new tab)
          </a>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Close
          </Button>
        </Drawer>
      )}
    </>
  );
}

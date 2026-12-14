"use client";
// Implements the cookie consent interface component.
import { useEffect, useState } from "react";
import { Cookie, Settings2, X } from "lucide-react";
import { Button } from "../ui/button";
import { Modal } from "../ui/modal";
const STORAGE_KEY = "trippilot-cookie-consent";
export function CookieConsent({ settingsOpen, setSettingsOpen }) {
  const [choice, setChoice] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setChoice(window.localStorage.getItem(STORAGE_KEY));
    setReady(true);
  }, []);
  const save = (value) => {
    window.localStorage.setItem(STORAGE_KEY, value);
    setChoice(value);
    setSettingsOpen(false);
  };
  return (
    <>
      {ready && !choice ? (
        <aside aria-label="Cookie preferences" className="landing-cookie-bar">
          <span className="landing-cookie-icon">
            <Cookie aria-hidden="true" />
          </span>
          <p>We use only essential cookies to make TripPilot work.</p>
          <div>
            <Button onClick={() => save("dismissed")} variant="outline">
              Dismiss
            </Button>
            <Button onClick={() => setSettingsOpen(true)} variant="ghost">
              <Settings2 aria-hidden="true" size={16} /> Settings
            </Button>
          </div>
          <Button
            aria-label="Dismiss cookie message"
            className="landing-cookie-close"
            onClick={() => save("dismissed")}
            variant="ghost"
          >
            <X aria-hidden="true" size={16} />
          </Button>
        </aside>
      ) : null}
      <Modal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        title="Cookie settings"
        description="TripPilot uses only the essential cookies needed for the site to work."
      >
        <div className="landing-cookie-settings">
          <p>
            <strong>Essential</strong>
            <span>Always on · Needed for the site to work.</span>
          </p>
          <Button onClick={() => save("necessary-only")}>Done</Button>
        </div>
      </Modal>
    </>
  );
}

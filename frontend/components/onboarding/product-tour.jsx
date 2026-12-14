// First-run product tour: four short, skippable steps shown once per browser.
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Compass,
  MapPinned,
  Plane,
  Sparkles,
} from "lucide-react";
import { Modal } from "../ui/modal.jsx";
import { Button } from "../ui/button.jsx";

const TOUR_KEY = "trippilot.tour.v1";

function tourAlreadySeen() {
  if (typeof window === "undefined" || !window.localStorage) return true;
  try {
    return window.localStorage.getItem(TOUR_KEY) === "done";
  } catch {
    return true;
  }
}

const steps = [
  {
    icon: Plane,
    title: "Build an itinerary",
    body: "Enter your destination, dates, and budget to get a day-by-day plan with cost estimates.",
  },
  {
    icon: MapPinned,
    title: "Review sources",
    body: "Open a stop to see its source and check which details are available.",
  },
  {
    icon: Sparkles,
    title: "Set your defaults",
    body: "Save your home city and preferred transport in Settings to prefill new plans.",
  },
  {
    icon: Compass,
    title: "Save trip details",
    body: "Keep places, booking confirmations, and notes with your trips.",
  },
];

export function ProductTour({ onStartPlanning }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!tourAlreadySeen()) setOpen(true);
  }, []);

  function finish() {
    try {
      window.localStorage?.setItem(TOUR_KEY, "done");
    } catch {
      // If storage is blocked the tour simply reappears next time.
    }
    setOpen(false);
  }

  const isLast = index === steps.length - 1;
  const step = steps[index];
  const Icon = step.icon;

  return (
    <Modal
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : finish())}
      title="Welcome to TripPilot"
      description="A quick look before you start."
    >
      <div className="product-tour">
        <div className="product-tour-icon">
          <Icon aria-hidden="true" />
        </div>
        <h3 className="product-tour-title">{step.title}</h3>
        <p className="product-tour-body">{step.body}</p>
        <div
          className="product-tour-dots"
          aria-label={`Step ${index + 1} of ${steps.length}`}
        >
          {steps.map((item, dot) => (
            <span
              aria-hidden="true"
              className={`product-tour-dot ${dot === index ? "is-active" : ""}`}
              key={item.title}
            />
          ))}
        </div>
        <div className="product-tour-actions">
          <Button onClick={finish} variant="ghost">
            Skip for now
          </Button>
          <Button
            onClick={() => {
              if (!isLast) {
                setIndex(index + 1);
                return;
              }
              finish();
              onStartPlanning?.();
            }}
            variant="primary"
          >
            {isLast ? (
              <>
                Start planning <Check aria-hidden="true" />
              </>
            ) : (
              <>
                Next <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

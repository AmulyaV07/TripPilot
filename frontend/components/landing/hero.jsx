"use client";
// Implements the hero interface component.
import { useEffect, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import Link from "../../lib/link.jsx";
export function LandingHero() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const change = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  return (
    <section
      aria-labelledby="landing-title"
      className={`landing-hero ${visible ? "is-visible" : "is-paused"}`}
    >
      <div
        aria-hidden="true"
        className="landing-hero-image landing-hero-image-one"
      />
      <div
        aria-hidden="true"
        className="landing-hero-image landing-hero-image-two"
      />
      <div
        aria-hidden="true"
        className="landing-hero-image landing-hero-image-three"
      />
      <div
        aria-hidden="true"
        className="landing-hero-image landing-hero-image-four"
      />
      <div aria-hidden="true" className="landing-hero-scrim" />
      <div className="landing-hero-copy">
        <p className="landing-eyebrow landing-hero-eyebrow">
          Travel planning, day by day
        </p>
        <h1 className="landing-hero-title display-font" id="landing-title">
          From places to plans.
        </h1>
        <p className="landing-hero-subcopy">
          Turn the places you want to visit into a day-by-day itinerary with
          routes, stays, and an estimated budget.
        </p>
        <Link
          className="ui-button ui-button-primary landing-hero-cta"
          href="/app/plan"
        >
          Start planning <ArrowRight aria-hidden="true" size={17} />
        </Link>
      </div>
      <div className="landing-hero-bottom">
        <a href="#stories">
          How it works <ArrowDown aria-hidden="true" size={15} />
        </a>
      </div>
    </section>
  );
}

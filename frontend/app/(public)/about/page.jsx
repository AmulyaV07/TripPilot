// Renders the page application screen.
import { BadgeCheck, Compass, Heart, Layers3 } from "lucide-react";
export const metadata = {
  title: "About TripPilot",
  description: "Learn what TripPilot is and how its travel plans are checked.",
};
export default function AboutPage() {
  return (
    <main className="public-main">
      <section className="public-hero">
        <p className="public-eyebrow">About</p>
        <h1 className="display-font">About TripPilot</h1>
        <p>
          TripPilot builds a draft itinerary from your destination, dates, and
          budget. It does not make reservations or take payments.
        </p>
      </section>
      <section className="public-feature-grid">
        <article>
          <span>
            <Heart aria-hidden="true" />
          </span>
          <h2>Set your preferences</h2>
          <p>Save your travel pace, interests, and budget preferences.</p>
        </article>
        <article>
          <span>
            <Layers3 aria-hidden="true" />
          </span>
          <h2>Organize your itinerary</h2>
          <p>Review places, stays, and transport for each day of the trip.</p>
        </article>
        <article>
          <span>
            <BadgeCheck aria-hidden="true" />
          </span>
          <h2>Review the estimates</h2>
          <p>
            TripPilot checks stops against available place data and compares
            estimated costs with your budget.
          </p>
        </article>
      </section>
      <section className="public-stack-note">
        <Compass aria-hidden="true" />
        <div>
          <h2>About the demo</h2>
          <p>
            The demo uses sample data. Flight and hotel prices are estimates,
            not offers from providers.
          </p>
        </div>
      </section>
    </main>
  );
}

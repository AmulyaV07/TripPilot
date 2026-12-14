// Public trust and verification page.
import { Link } from "react-router-dom";

export default function TrustPage() {
  return (
    <main className="trust-page">
      <h1>Sources and estimates</h1>
      <p>
        TripPilot checks suggested stops against available place data. This does
        not confirm opening hours, availability, or current prices.
      </p>
      <section>
        <h2>Before you book</h2>
        <ul>
          <li>Flight and hotel prices are estimates, not quotes.</li>
          <li>
            Check current rates, hours, and availability with the provider.
          </li>
          <li>TripPilot does not make reservations or take payments.</li>
        </ul>
      </section>
      <Link to="/">Home</Link>
    </main>
  );
}

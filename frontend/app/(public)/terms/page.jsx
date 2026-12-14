// Honest terms of use describing what TripPilot does and does not claim.
export const metadata = { title: "Terms of use · TripPilot" };
export default function TermsPage() {
  return (
    <main className="public-main legal-main">
      <p className="legal-template-badge">Draft · not legally reviewed</p>
      <h1 className="display-font">Terms of use</h1>
      <p className="legal-updated">Last updated December 2, 2026</p>
      <article>
        <h2>About this draft</h2>
        <p>
          This is a description of the TripPilot demo, not a final agreement.
        </p>

        <h2>What TripPilot does</h2>
        <p>
          TripPilot builds a draft itinerary from your trip details. Suggested
          stops and costs use available sources or sample data.
        </p>

        <h2>Prices are estimates, not quotes</h2>
        <p>
          Flight and stay prices come from built-in sample data, not live
          inventory. Hotel totals are estimates, not quotes. Nothing in the app
          is a booking, and no price here is guaranteed. Confirm current prices,
          availability and details directly with the provider before you pay
          anything.
        </p>

        <h2>Check details before travel</h2>
        <p>
          A plan is a starting point, not travel advice. Schedules, opening
          hours, routes and prices change. Check the details that matter to you
          and decide whether a plan fits your needs.
        </p>

        <h2>Your account and content</h2>
        <p>
          Keep your login details to yourself and only add information you are
          comfortable storing. The trips, notes and preferences you create
          belong to you, and you can export or delete them from Settings.
        </p>

        <h2>No booking, no payment</h2>
        <p>
          TripPilot does not take payments or make reservations. If you book
          with an external provider, its terms and prices apply.
        </p>

        <h2>Demo availability</h2>
        <p>
          The app is provided as-is while it is being built. Features, sample
          data and these terms may change. Use the app to plan, and confirm
          anything important with the relevant provider before you travel.
        </p>

        <h2>Contact</h2>
        <p>
          The demo has no support inbox. The sample form does not deliver
          messages.
        </p>
      </article>
    </main>
  );
}

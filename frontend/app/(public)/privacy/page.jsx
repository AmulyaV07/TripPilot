// Honest privacy notice describing what TripPilot actually stores.
export const metadata = { title: "Privacy notice · TripPilot" };
export default function PrivacyPage() {
  return (
    <main className="public-main legal-main">
      <p className="legal-template-badge">Draft · not legally reviewed</p>
      <p className="public-eyebrow">Data and privacy</p>
      <h1 className="display-font">Privacy notice</h1>
      <p className="legal-updated">Last updated December 2, 2026</p>
      <article>
        <h2>About this notice</h2>
        <p>This draft describes how the current TripPilot demo handles data.</p>

        <h2>Demo sign-in</h2>
        <p>
          The demo keeps account details and a password hash in this browser. A
          browser cookie keeps you signed in. There is no server account, Google
          sign-in, or email verification service.
        </p>

        <h2>What we store about your trips</h2>
        <p>
          Trip records can include dates, budgets, suggested places, and
          itineraries. When the API is connected, it uses a separate signed
          visitor cookie to associate trips and saved data with your browser.
        </p>

        <h2>What stays only in your browser</h2>
        <p>
          The offline demo keeps trips, saved places, and settings in this
          browser. Some trip edits and notes also remain in this browser when
          the API is connected. Clearing site data removes local records but
          does not delete records already stored by the API.
        </p>

        <h2>Third parties we send data to</h2>
        <p>
          A deployment with live data enabled may send planning inputs to
          mapping, weather, places, routing, and language-model providers.
          Flights and stays use sample data. Map tiles may still load from Esri
          when you view a map.
        </p>

        <h2>Your data controls</h2>
        <p>
          Use Settings → Your data to export or delete the planning data
          available to your browser.
        </p>

        <h2>Contact</h2>
        <p>
          The demo has no support inbox. The sample contact form does not
          deliver messages.
        </p>
      </article>
    </main>
  );
}

// Renders the page application screen.
import Link from "../../../lib/link.jsx";
export const metadata = {
  title: "Try TripPilot",
  description: "Use the TripPilot demo in your browser.",
};
export default function GetAppPage() {
  return (
    <main className="public-main get-app-main">
      <section className="get-app-content">
        <div className="get-app-copy">
          <p className="public-eyebrow">Browser demo</p>
          <h1 className="display-font">Try TripPilot</h1>
          <p>
            Create a demo account to build an itinerary and save places. Your
            demo sign-in works only in this browser.
          </p>
          <div className="get-app-actions">
            <Link className="ui-button ui-button-primary" href="/signup">
              Create a demo account
            </Link>
            <Link className="ui-button ui-button-outline" href="/login">
              Log in
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

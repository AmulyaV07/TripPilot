// Renders the error application screen.
// Displays the shared error recovery screen.
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Link } from "../lib/link.jsx";

export default function ErrorPage({
  error,
  reset = () => window.location.reload(),
}) {
  useEffect(() => {
    if (error) console.error(error);
  }, [error]);
  return (
    <main className="public-state-page">
      <span className="public-state-icon">
        <AlertTriangle aria-hidden="true" />
      </span>
      <p className="public-eyebrow">Page error</p>
      <h1 className="display-font">This page couldn’t load</h1>
      <p>Reload the page or return to the homepage.</p>
      <div className="public-state-actions">
        <button className="ui-button ui-button-primary" onClick={reset}>
          Try again
        </button>
        <Link className="ui-button ui-button-outline" href="/">
          Back home
        </Link>
      </div>
    </main>
  );
}

// Renders the not found application screen.
import Link from "../lib/link.jsx";
import { ArrowLeft, Compass } from "lucide-react";
export default function NotFound() {
  return (
    <main className="public-state-page">
      <span className="public-state-icon">
        <Compass aria-hidden="true" />
      </span>
      <p className="public-eyebrow">Error 404</p>
      <h1 className="display-font">Page not found</h1>
      <p>The link may be incorrect or the page may have moved.</p>
      <Link className="ui-button ui-button-primary" href="/">
        <ArrowLeft aria-hidden="true" size={16} /> Back to home
      </Link>
    </main>
  );
}

// Implements the site shell interface component.
import Link from "../../lib/link.jsx";
import { ArrowUpRight } from "lucide-react";
import { BrandMark } from "../ui/brand-mark.jsx";
export function PublicSiteShell({ children }) {
  return (
    <div className="public-site theme-light">
      <header className="public-header" id="top">
        <Link aria-label="TripPilot home" className="landing-wordmark" href="/">
          <BrandMark />
          <span>TripPilot</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/about">About</Link>
          <Link href="/help">Help</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <Link className="ui-button ui-button-outline" href="/app/plan">
          Plan a trip <ArrowUpRight aria-hidden="true" size={15} />
        </Link>
      </header>
      {children}
      <footer className="public-footer" id="footer">
        <Link aria-label="TripPilot home" className="landing-wordmark" href="/">
          <BrandMark />
          <span>TripPilot</span>
        </Link>
        <nav aria-label="Footer navigation">
          <Link href="/signup">Create an account</Link>
          <Link href="/about">About</Link>
          <Link href="/help">Help</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
        <small>© {new Date().getFullYear()} TripPilot</small>
      </footer>
    </div>
  );
}

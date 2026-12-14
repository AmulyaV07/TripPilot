// Renders the landing-page navigation capsule and its mobile disclosure.
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "../../lib/link.jsx";
import { BrandMark } from "../ui/brand-mark.jsx";

const sections = [
  { label: "Destinations", id: "explore" },
  { label: "How it works", id: "stories" },
];

export function LandingNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef(null);
  const menuButton = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const desktop = window.matchMedia("(min-width: 761px)");
    const closeOutside = (event) => {
      if (!header.current?.contains(event.target)) setMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [menuOpen]);

  function followSection(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    document.getElementById(id)?.focus({ preventScroll: true });
    setMenuOpen(false);
  }

  return (
    <header className="landing-nav" role="banner" ref={header}>
      <div className="landing-nav-inner">
        <Link aria-label="TripPilot home" className="landing-wordmark" href="/">
          <BrandMark />
          <span>TripPilot</span>
        </Link>
        <Link className="landing-plan-link" href="/app/plan">
          Plan a trip <ArrowUpRight aria-hidden="true" size={15} />
        </Link>
        <button
          aria-controls="landing-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="landing-menu-toggle"
          ref={menuButton}
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          {menuOpen ? (
            <X aria-hidden="true" size={19} />
          ) : (
            <Menu aria-hidden="true" size={19} />
          )}
        </button>
        <nav
          aria-label="Site navigation"
          className={`landing-nav-links${menuOpen ? " is-open" : ""}`}
          id="landing-navigation"
        >
          {sections.map(({ label, id }) => (
            <a
              href={`#${id}`}
              key={id}
              onClick={(event) => followSection(event, id)}
            >
              {label}
            </a>
          ))}
          <Link href="/login" onClick={() => setMenuOpen(false)}>
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

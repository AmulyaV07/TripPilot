// Links to every capability from the home dashboard.
import Link from "../../lib/link.jsx";
import { CAPABILITIES } from "./capabilities.js";
import "../../app/control.css";

export function CapabilityGrid() {
  return (
    <section className="capability-section" aria-label="Capabilities">
      <h2>Travel intelligence</h2>
      <ul className="capability-grid">
        {CAPABILITIES.map(({ title, detail, to, kind }) => (
          <li key={title}>
            <Link className="capability-card" href={to}>
              <strong>{title}</strong>
              <span>{detail}</span>
              <small>{kind}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

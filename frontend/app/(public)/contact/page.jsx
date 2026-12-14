// Gives visitors a route to help for the preview's supported workflows.
import { ArrowUpRight, BookOpen, LogIn, Shield } from "lucide-react";
import { ContactForm } from "../../../components/public/contact-form";
import { demoMode } from "../../../lib/api/index.js";
import Link from "../../../lib/link.jsx";

const supportLinks = [
  {
    title: "Planning and bookings",
    description: "Itineraries, price estimates, and trip changes.",
    href: "/help",
    icon: BookOpen,
  },
  {
    title: "Account access",
    description: "Sign in to your TripPilot workspace.",
    href: "/login",
    icon: LogIn,
  },
  {
    title: "Privacy and data",
    description: "See what TripPilot stores and how to manage it.",
    href: "/privacy",
    icon: Shield,
  },
];

export const metadata = {
  title: "Contact TripPilot",
  description: "Get help with trips, account access, and data.",
};
export default function ContactPage() {
  return (
    <main className="public-main contact-main">
      <section className="contact-intro">
        <h1 className="display-font">How can we help?</h1>
        <p>Find answers about trip planning, your account, and your data.</p>
      </section>
      <section aria-labelledby="contact-help-title" className="contact-help">
        <h2 id="contact-help-title">Support resources</h2>
        <ul>
          {supportLinks.map(({ title, description, href, icon: Icon }) => (
            <li key={href}>
              <Link href={href}>
                <span className="contact-help-icon">
                  <Icon aria-hidden="true" size={20} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>
                <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </li>
          ))}
        </ul>
        <p>Direct messaging is unavailable in this preview.</p>
      </section>
      {demoMode ? (
        <details className="contact-sample">
          <summary>Try the sample contact form</summary>
          <ContactForm />
        </details>
      ) : null}
    </main>
  );
}

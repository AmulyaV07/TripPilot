"use client";
// Implements the help page content interface component.
import Link from "../../lib/link.jsx";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "../ui/input";
const faqs = [
  {
    category: "Planning",
    question: "How does TripPilot build an itinerary?",
    answer:
      "It starts with your destination, dates, budget and preferences, then gathers matching places and transport options into a day-by-day plan.",
  },
  {
    category: "Planning",
    question: "Can I change a trip after it is created?",
    answer:
      "Yes. A trip is a working plan. You can edit details, save places and rearrange the itinerary as your ideas change.",
  },
  {
    category: "Suggestions",
    question: "How are suggestions checked?",
    answer:
      "TripPilot checks suggested stops against available place data. If a data source is unavailable, the plan may be incomplete.",
  },
  {
    category: "Suggestions",
    question: "Are prices live booking prices?",
    answer:
      "No. Flight and hotel prices are sample estimates. Confirm rates and availability with the provider.",
  },
  {
    category: "Privacy",
    question: "Does the demo need an account or API key?",
    answer:
      "The workspace uses a browser-only demo sign-in. You do not need a provider account or an API key.",
  },
  {
    category: "Privacy",
    question: "How can I export or delete my data?",
    answer:
      "Open Settings, then Your data, to export or delete the data available to your browser.",
  },
];
const categories = ["All", ...new Set(faqs.map((faq) => faq.category))];
export function HelpPageContent() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const filtered = useMemo(
    () =>
      faqs.filter(
        (faq) =>
          (category === "All" || faq.category === category) &&
          `${faq.question} ${faq.answer}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [query, category],
  );
  return (
    <main className="public-main">
      <section className="public-hero help-hero">
        <p className="public-eyebrow">Support</p>
        <h1 className="display-font">Help center</h1>
        <label className="help-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search help articles</span>
          <Input
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search help"
            value={query}
          />
        </label>
      </section>
      <section aria-label="Frequently asked questions" className="help-content">
        <div aria-label="FAQ categories" className="help-categories">
          {categories.map((item) => (
            <button
              aria-pressed={category === item}
              className={category === item ? "is-active" : ""}
              key={item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="help-accordion">
          {filtered.length ? (
            filtered.map((faq) => (
              <details key={faq.question}>
                <summary>
                  {faq.question}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))
          ) : (
            <p className="help-no-results">
              No matching questions. Try a different search.
            </p>
          )}
        </div>
        <p className="help-contact-note">
          <Link href="/trust">How TripPilot checks plans</Link>
        </p>
      </section>
    </main>
  );
}

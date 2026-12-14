"use client";
// Implements the feature stack interface component.
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Check } from "lucide-react";
import { StoryIllustration } from "./story-illustrations.jsx";
const stories = [
  {
    id: "understands",
    tab: "Understands",
    tone: "blue",
    eyebrow: "A little more you",
    title: "Your kind of trip starts with a feeling.",
    body: "Tell TripPilot what you love, what you want to skip, and how you like to spend a day. The plan starts with you.",
    illustration: "Your preferences",
    chips: ["Slow mornings", "Local food", "Near the water"],
  },
  {
    id: "plans",
    tab: "Plans",
    tone: "orange",
    eyebrow: "Good ideas, made doable",
    title: "From a rough idea to a day worth remembering.",
    body: "A few days away or the long-awaited escape, bring places, stays and moments together in one thoughtful itinerary.",
    illustration: "Your daily itinerary",
    chips: ["Walkable day", "3 nights", "₹15,000 budget"],
  },
  {
    id: "verifies",
    tab: "Verifies",
    tone: "green",
    eyebrow: "Confidence comes along",
    title: "Know what fits before you set off.",
    body: "See how each suggestion fits your time, budget and preferences, with helpful context alongside the plan.",
    illustration: "Your planning checks",
    chips: ["Budget on track", "Travel time checked", "Weather considered"],
  },
];
function StoryCard({ index, progress, activeTab, onTabClick }) {
  const item = stories[index];
  const reduceMotion = useReducedMotion();
  const scale = useTransform(
    progress,
    [index / 3, (index + 0.76) / 3, (index + 1) / 3],
    [1, 1, 0.94],
  );
  const style = reduceMotion ? undefined : { scale };
  return (
    <motion.article
      className={`landing-story landing-story-${item.tone}`}
      style={{ top: `calc(88px + ${index * 14}px)`, ...style }}
      initial={reduceMotion ? false : { y: 18 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="landing-story-copy">
        <p className="landing-eyebrow">{item.eyebrow}</p>
        <h3 className="display-font">{item.title}</h3>
        <p>{item.body}</p>
        <div
          aria-label="Trip planning steps"
          className="landing-story-tabs"
          role="tablist"
        >
          {stories.map((story) => (
            <button
              aria-selected={activeTab === story.id}
              className={activeTab === story.id ? "is-active" : ""}
              id={`story-tab-${index}-${story.id}`}
              key={story.id}
              onClick={() => onTabClick(story.id)}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                  event.preventDefault();
                  const step = event.key === "ArrowRight" ? 1 : -1;
                  const next =
                    (stories.findIndex(
                      (candidate) => candidate.id === activeTab,
                    ) +
                      step +
                      stories.length) %
                    stories.length;
                  onTabClick(stories[next].id);
                  document
                    .getElementById(`story-tab-${index}-${stories[next].id}`)
                    ?.focus({ preventScroll: true });
                }
              }}
              role="tab"
              tabIndex={activeTab === story.id ? 0 : -1}
            >
              {story.tab}
            </button>
          ))}
        </div>
      </div>
      <figure className="landing-story-art">
        <StoryIllustration step={item.id} />
        <figcaption>
          <span className="landing-story-art-title">{item.illustration}</span>
          <ul className="landing-floating-chips">
            {item.chips.map((chip) => (
              <li key={chip}>
                <Check aria-hidden="true" size={13} />
                {chip}
              </li>
            ))}
          </ul>
        </figcaption>
      </figure>
    </motion.article>
  );
}
export function FeatureStack() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const track = useRef(null);
  const progress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.45,
  });
  const [active, setActive] = useState(stories[0].id);
  function cardStops() {
    if (!track.current) return [];
    let top = window.scrollY + track.current.getBoundingClientRect().top;
    return Array.from(track.current.children, (card) => {
      const style = getComputedStyle(card);
      top += parseFloat(style.marginTop) || 0;
      const stop = top - (parseFloat(style.top) || 0);
      top += card.offsetHeight;
      return stop;
    });
  }

  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const index = cardStops().findLastIndex((stop) => scrollY >= stop - 2);
        setActive(stories[Math.max(0, index)].id);
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  const jumpTo = (id) => {
    const top = cardStops()[stories.findIndex((story) => story.id === id)];
    if (top === undefined) return;
    window.scrollTo({
      top: Math.ceil(top),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  return (
    <section
      aria-label="How TripPilot helps"
      className="landing-stories"
      id="stories"
      tabIndex={-1}
      ref={ref}
    >
      <div className="landing-section-heading">
        <p className="landing-eyebrow">More than a places list</p>
        <h2 className="display-font">
          The whole trip, <em>connected.</em>
        </h2>
      </div>
      <div className="landing-stories-track" ref={track}>
        {stories.map((story, index) => (
          <StoryCard
            activeTab={active}
            index={index}
            key={story.id}
            onTabClick={jumpTo}
            progress={progress}
          />
        ))}
      </div>
    </section>
  );
}

"use client";
// Implements the landing page interface component.
import Link from "../../lib/link.jsx";
import { ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "../ui/brand-mark.jsx";
import { Button } from "../ui/button";
import { CookieConsent } from "./cookie-consent";
import { DestinationCarousel } from "./destination-carousel";
import { FeatureStack } from "./feature-stack";
import { LandingHero } from "./hero";
import { LandingCursor } from "./landing-cursor";
import { LandingLoginProvider, useLandingLogin } from "./login-modal-provider";
import { LandingNavigation } from "./navigation";
function LandingContent() {
  const { openAssistant } = useLandingLogin();
  const closingVideo = useRef(null);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);

  useEffect(() => {
    const video = closingVideo.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches || !window.IntersectionObserver) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.25 || reducedMotion.matches) return;

        observer.disconnect();
        video.src = "/images/landing/closing-cappadocia.mp4";
        video.play().catch(() => video.removeAttribute("src"));
      },
      { threshold: 0.25 },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <main className="landing-page theme-light" id="top">
      <LandingCursor />
      <LandingNavigation />
      <LandingHero />
      <section
        aria-labelledby="landing-benefits-title"
        className="landing-benefits"
      >
        <motion.div
          className="landing-section-heading"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="landing-eyebrow">Plan trips that fit your life</p>
          <h2 className="display-font" id="landing-benefits-title">
            Build trips
            <br />
            <em>with verified details.</em>
          </h2>
          <p>Stays, transport, and plans in one place.</p>
        </motion.div>
        <div className="landing-benefit-grid">
          <motion.article
            className="landing-benefit landing-benefit-watch"
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.65,
              delay: 0.04,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div aria-hidden="true" className="landing-benefit-art">
              <span className="landing-watch-ring" />
              <span className="landing-watch-pill">
                Every Friday
                <br />
                <b>Beach days in reach</b>
              </span>
            </div>
            <p className="landing-eyebrow">Watch</p>
            <h3 className="display-font">Save places and prices you like.</h3>
            <p>Save a hotel or flight, see it on your next trip.</p>
          </motion.article>
          <motion.article
            className="landing-benefit landing-benefit-build"
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.65,
              delay: 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div aria-hidden="true" className="landing-benefit-art">
              <span className="landing-build-day">
                Day 01 <b>Arrive & unwind</b>
              </span>
              <span className="landing-build-day">
                Day 02 <b>Wander the lanes</b>
              </span>
              <span className="landing-build-day">
                Day 03 <b>One last swim</b>
              </span>
            </div>
            <p className="landing-eyebrow">Build</p>
            <h3 className="display-font">Build a day-by-day plan.</h3>
            <p>Stays, transport, and activities in one itinerary.</p>
          </motion.article>
          <motion.article
            className="landing-benefit landing-benefit-explore"
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.65,
              delay: 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div aria-hidden="true" className="landing-benefit-art">
              <span className="landing-explore-sun" />
              <span className="landing-explore-hill hill-one" />
              <span className="landing-explore-hill hill-two" />
              <span className="landing-explore-label">
                A small detour
                <br />
                <b>worth taking</b>
              </span>
            </div>
            <p className="landing-eyebrow">Explore</p>
            <h3 className="display-font">
              Find local spots between the main sights.
            </h3>
            <p>Local spots and fresh ideas shape your plan.</p>
          </motion.article>
          <motion.article
            className="landing-benefit landing-benefit-verify"
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.65,
              delay: 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div aria-hidden="true" className="landing-benefit-art">
              <span className="landing-check-orbit">
                <span>✓</span>
              </span>
              <span className="landing-verify-tag">Fits your time</span>
              <span className="landing-verify-tag">Within your budget</span>
            </div>
            <p className="landing-eyebrow">Verify</p>
            <h3 className="display-font">See why each suggestion fits.</h3>
            <p>See the source and reasoning for each stop.</p>
          </motion.article>
        </div>
      </section>
      <FeatureStack />
      <DestinationCarousel />
      <section className="landing-closing" id="start-planning">
        <video
          aria-hidden="true"
          className="landing-closing-video"
          muted
          playsInline
          poster="/images/landing/closing-cappadocia-poster.webp"
          ref={closingVideo}
        />
        <div className="landing-closing-scrim" />
        <motion.div
          className="landing-closing-copy"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="landing-eyebrow">Your next trip starts here</p>
          <h2 className="display-font">
            Go where you
            <br />
            <em>want to go.</em>
          </h2>
          <Button className="landing-closing-cta" onClick={openAssistant}>
            Set up your assistant <ArrowRight aria-hidden="true" size={17} />
          </Button>
        </motion.div>
      </section>
      <footer className="landing-footer" id="footer">
        <div className="landing-footer-main">
          <Link
            aria-label="TripPilot home"
            className="landing-footer-brand"
            href="/"
          >
            <BrandMark />
            <span className="display-font">TripPilot</span>
          </Link>
          <nav aria-label="Footer navigation" className="landing-footer-links">
            <div className="landing-footer-column">
              <h3>Explore</h3>
              <a href="#explore">Destinations</a>
              <a href="#stories">How it works</a>
              <Link className="landing-footer-plan" href="/app/plan">
                Plan a trip <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
            </div>
            <div className="landing-footer-column">
              <h3>TripPilot</h3>
              <Link href="/about">About</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/login">Sign in</Link>
            </div>
          </nav>
        </div>
        <div className="landing-footer-bottom">
          <span>© {new Date().getFullYear()} TripPilot</span>
          <div className="landing-footer-legal">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <button type="button" onClick={() => setCookieSettingsOpen(true)}>
              Cookie settings
            </button>
          </div>
          <a className="landing-footer-top" href="#top">
            Back to top <ArrowUp aria-hidden="true" size={15} />
          </a>
        </div>
      </footer>
      <CookieConsent
        settingsOpen={cookieSettingsOpen}
        setSettingsOpen={setCookieSettingsOpen}
      />
    </main>
  );
}
export function LandingPage() {
  return (
    <LandingLoginProvider>
      <LandingContent />
    </LandingLoginProvider>
  );
}

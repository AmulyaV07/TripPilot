"use client";
// Implements the landing cursor interface component.
import { useEffect, useState } from "react";
export function LandingCursor() {
  const [position, setPosition] = useState({ x: -40, y: -40 });
  const [visible, setVisible] = useState(false);
  const [interactive, setInteractive] = useState(false);
  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;
    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      setPosition({ x: event.clientX, y: event.clientY });
      setVisible(true);
      const target = event.target;
      setInteractive(
        target instanceof Element &&
          Boolean(
            target.closest(
              "a, button, [role='button'], input, select, textarea",
            ),
          ),
      );
    };
    const hide = () => setVisible(false);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", hide);
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", hide);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);
  return (
    <span
      aria-hidden="true"
      className={`landing-cursor ${visible ? "is-visible" : ""} ${interactive ? "is-interactive" : ""}`}
      style={{ left: position.x, top: position.y }}
    >
      <svg className="landing-cursor-arrow" viewBox="0 0 24 24" fill="none">
        <path
          d="M5 3.5 19.5 12l-6.2 1.1-3.2 6.1L5 3.5Z"
          fill="currentColor"
          stroke="var(--landing-cursor-outline)"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
      <span className="landing-cursor-ring" />
    </span>
  );
}

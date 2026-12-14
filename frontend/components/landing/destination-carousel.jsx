"use client";
// Implements the destination carousel interface component.
import Image from "../../lib/image.jsx";
import Link from "../../lib/link.jsx";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MoveUpRight } from "lucide-react";
import { Button } from "../ui/button";
const destinations = [
  {
    name: "Goa",
    region: "India",
    image: "/images/landing/guide-goa.webp",
    alt: "People gather along the shoreline in Goa",
  },
  {
    name: "Jaipur",
    region: "Rajasthan, India",
    image: "/images/landing/guide-jaipur.webp",
    alt: "The pink sandstone facade of Hawa Mahal in Jaipur",
  },
  {
    name: "Kochi",
    region: "Kerala, India",
    image: "/images/landing/guide-kochi.webp",
    alt: "Traditional fishing nets on the Kochi shore at sunset",
  },
  {
    name: "Hampi",
    region: "Karnataka, India",
    image: "/images/landing/guide-hampi.webp",
    alt: "Ancient stone temples and boulders in Hampi",
  },
  {
    name: "Kyoto",
    region: "Japan",
    image: "/images/landing/guide-kyoto.webp",
    alt: "A narrow Kyoto lane lined with traditional houses",
  },
  {
    name: "Lisbon",
    region: "Portugal",
    image: "/images/landing/guide-lisbon.webp",
    alt: "A yellow tram moves along a Lisbon street",
  },
];
export function DestinationCarousel() {
  const ref = useRef(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const move = (direction) =>
    ref.current?.scrollBy({
      left: direction * (ref.current.clientWidth * 0.74),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  const pointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button === 0) {
      suppressClick.current = false;
      drag.current = {
        x: event.clientX,
        scroll: event.currentTarget.scrollLeft,
        pointerId: event.pointerId,
      };
    }
  };
  const pointerMove = (event) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const distance = event.clientX - start.x;
    if (!suppressClick.current) {
      if (Math.abs(distance) < 6) return;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    event.currentTarget.scrollLeft = start.scroll - distance;
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };
  return (
    <section className="landing-explore" id="explore" tabIndex={-1}>
      <div className="landing-carousel-heading">
        <div>
          <p className="landing-eyebrow">A good place to start</p>
          <h2 className="display-font">See where the day takes you.</h2>
        </div>
        <div className="landing-carousel-controls">
          <Button
            aria-label="Scroll destinations left"
            className="landing-carousel-arrow"
            onClick={() => move(-1)}
            variant="outline"
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
          <Button
            aria-label="Scroll destinations right"
            className="landing-carousel-arrow"
            onClick={() => move(1)}
            variant="outline"
          >
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div
        aria-label="Featured destinations"
        className={`landing-destination-rail ${dragging ? "is-dragging" : ""}`}
        onClickCapture={(event) => {
          if (event.detail === 0 || !suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
        }}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onPointerLeave={() => {
          if (!suppressClick.current) endDrag();
        }}
        ref={ref}
        role="list"
      >
        {destinations.map(({ name, region, image, alt }) => {
          const country = region.split(", ").at(-1);
          const query = new URLSearchParams({ destination: name, country });
          return (
            <div
              className="landing-destination-item"
              key={name}
              role="listitem"
            >
              <Link
                aria-label={`Plan a trip to ${name}`}
                className="landing-destination-card"
                draggable={false}
                href={`/app/plan?${query}`}
              >
                <Image
                  alt={alt}
                  draggable={false}
                  fill
                  priority={name === "Goa"}
                  sizes="(max-width: 760px) 78vw, 28vw"
                  src={image}
                />
                <span className="landing-destination-shade" />
                <span className="landing-destination-copy">
                  <span>{region}</span>
                  <strong className="display-font">{name}</strong>
                </span>
                <span className="landing-destination-arrow">
                  <MoveUpRight aria-hidden="true" />
                </span>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}

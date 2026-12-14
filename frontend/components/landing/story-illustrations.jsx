// Draws a distinct illustration for each step in the landing page story.
export function StoryIllustration({ step }) {
  return (
    <svg
      aria-hidden="true"
      className="landing-story-drawing"
      data-step={step}
      fill="none"
      viewBox="0 0 420 270"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {step === "understands" && (
        <>
          <path
            d="M19 197 127 141l105 38 132-68-87 97-106-37-118 58Z"
            fill="currentColor"
            opacity=".1"
          />
          <path
            d="m27 102 101-42 104 31 117-49M40 133l85-33 106 34 140-66M49 176l74-32 104 32 155-70M79 219l45-22 103 33 109-45M128 60l-4 137M232 91l-5 139"
            stroke="currentColor"
            strokeWidth="1.6"
            opacity=".34"
          />
          <path
            d="M94 178c72-57 63-14 108-25 39-9 40-48 93-58"
            stroke="currentColor"
            strokeDasharray="3 8"
            strokeWidth="3"
          />
          <circle cx="94" cy="178" r="8" fill="currentColor" />
          <path
            d="M295 53a24 24 0 0 0-24 24c0 17 24 40 24 40s24-23 24-40a24 24 0 0 0-24-24Z"
            fill="currentColor"
          />
          <circle cx="295" cy="77" r="7" fill="var(--story-card-background)" />
          <path
            d="M65 68v24m-12-12h24m-20-8 16 16m0-16L57 88"
            opacity=".65"
            stroke="currentColor"
            strokeWidth="2"
          />
        </>
      )}
      {step === "plans" && (
        <>
          <rect
            x="89"
            y="33"
            width="249"
            height="169"
            rx="17"
            transform="rotate(9 89 33)"
            fill="currentColor"
            opacity=".13"
          />
          <rect
            x="65"
            y="52"
            width="274"
            height="172"
            rx="18"
            fill="var(--story-card-background)"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M65 96h274M128 118h178m-178 34h178m-178 34h178"
            stroke="currentColor"
            strokeWidth="1.4"
            opacity=".33"
          />
          <path
            d="M107 45v26m183-26v26m-186 57v68m24-68h97m-97 34h133m-133 34h83"
            stroke="currentColor"
            strokeWidth="4"
          />
          <circle cx="104" cy="128" r="7" fill="currentColor" />
          <circle cx="104" cy="162" r="7" fill="currentColor" />
          <circle cx="104" cy="196" r="7" fill="currentColor" />
          <path
            d="m347 104 18-9m-7 25 16-2"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </>
      )}
      {step === "verifies" && (
        <>
          <path
            d="M96 36h175l31 30v156l-13-9-13 9-13-9-13 9-13-9-13 9-13-9-13 9-13-9-13 9-13-9-13 9-13-9-13 9-13-9-13 9V36Z"
            fill="var(--story-card-background)"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M271 37v29h29M119 133h147m-147 54h126"
            stroke="currentColor"
            strokeWidth="1.7"
            opacity=".45"
          />
          <path
            d="M121 83h80m-80 24h111m-111 50h62m-62 14h97"
            stroke="currentColor"
            strokeWidth="5"
          />
          <circle cx="302" cy="153" r="44" fill="currentColor" />
          <path
            d="m281 153 14 14 27-29"
            stroke="var(--story-card-background)"
            strokeWidth="7"
          />
          <path
            d="M338 95v-15m8 22 14-7m-111 104 5 12"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </>
      )}
    </svg>
  );
}

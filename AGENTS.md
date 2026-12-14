# AGENTS.md: TripPilot rules

## Project

TripPilot is a gated multi-agent travel planner using the JavaScript-only
stack below.
Design: `docs/DESIGN.md`. Progress log: `docs/PROGRESS.md`.

The project is JavaScript only (no TypeScript). Frontend is React 18 + Vite + React Router in frontend/, backend is Node + Fastify in backend/, shared contracts live in shared/. Keep files short and add a purpose comment at the top of each. Never add Next.js or TypeScript.

## Project shape

The project is JavaScript only. Frontend: React + Vite in `frontend/`.
Backend: Node + Fastify in `backend/`. Shared contracts: `shared/`.

Do not change the existing frontend look. Do not run the Identity Track
(R1 to R6). Do not use reference frames, screenshots or videos of other
products for any design work. Work only on the phase you are given, on its
own branch, and stop when it is done.

Do not give an agent: more than one phase at once, the reference folders,
or permission to add paid services or new dependencies you did not approve.

## Stack

Node 20+, JavaScript (ESM), React 18 + Vite + React Router, Node + Fastify,
LangGraph.js (`@langchain/langgraph`), Zod, Prisma + PostgreSQL, Redis
(cache), Tailwind, Vitest and pino. Use npm workspaces. Monorepo layout:
`frontend/`, `backend/` and `shared/`.

## Hard rules

1. Work on ONE phase at a time. Before implementation, write a short plan
   and wait for the user's OK. Never start the next phase unless told, and
   never paste its prompt until the current phase passes its gate and is
   committed.
2. Build order: Phase 0, Phase 1, Frontend Track F1–F15 entirely on mock
   data, then Phase 2, Phases 3–8, and the short Phase 9 live-API wiring
   step followed by Phases 10–11. The F15 gate must pass before Phase 2
   starts. The mock frontend and backend share one event contract.
3. Before writing graph code, read the current official LangGraph.js docs.
   Do not rely on memory for the API.
4. Every agent and tool has a Zod input schema and a Zod output schema.
   Parse at every boundary. Never pass unvalidated data.
5. Every stage returns `StageResult = { status: "ok" | "degraded" |
"failed", data, errors }`. The graph follows an edge only from `ok` or
   `degraded`.
6. The LLM may only use entities present in tool outputs. Plan items
   reference entities by ID.
7. Every external API sits behind an interface with a mock implementation
   and fixtures. `DEMO_MODE=1` uses mocks only and makes no network calls.
8. Every external call goes through the resilience wrapper (timeout, retry
   with backoff, circuit breaker).
9. No secrets in code. Read env only through the validated config module.
   Keep `.env.example` up to date.
10. Do not add TypeScript, type annotations or TypeScript-only files.
    Prefer small pure functions.
11. Every phase ends with tests for the happy path AND the failure path.
12. Never use Amadeus: the supplied build spec states its Self-Service
    portal was decommissioned on 17 July 2026. Flights and hotels use
    curated deterministic fixtures by default. Duffel test mode may be an
    optional, replaceable flight source and must be labeled indicative.
    Hotel prices are estimates.

## Settled technical decisions

These defaults are decided; do not ask the user to choose them again.
Change one only if implementation evidence shows a concrete blocker, and
explain the tradeoff before changing it.

- LLM: Gemini free tier behind a provider-neutral wrapper; provider and
  model are config values. Check current free-tier terms when credentials
  are configured; never assume limits are fixed.
- Runtime: Node.js 20 or newer, JavaScript ESM.
- Package manager: npm with workspaces.
- Layout: `frontend/` (React + Vite), `backend/` (Node + Fastify), and
  `shared/` (contracts and fixtures).
- Geocoding: Nominatim with identifying User-Agent, cache, and about one
  request per second.
- Weather: Open-Meteo, no key for intended free use.
- Attractions: OpenTripMap behind an interface, with fixture fallback.
- Routes: OSRM public demo for light demo use or OpenRouteService with a
  free key; always retain fixture fallback.
- Flights/hotels: curated fixtures by default; no Amadeus. Duffel test mode
  is an optional flight source, not real inventory.
- Database/cache: PostgreSQL with Prisma and Redis; use Docker Compose.
- Queue: BullMQ is a stretch goal. Start with a plain async run.
- Mock-first: every external API has an interface and recorded fixture
  mock. `DEMO_MODE=1` is fully offline. Tests use deterministic mocks.
- The Vite frontend uses `VITE_DEMO_MODE=1` as the offline, no-key,
  no-backend twin of `DEMO_MODE=1`.

## Frontend Track (F1–F15)

Build all listed routes and screens on mock data before any agent work.
The whole UI must pass the F15 gate before Phase 2 starts. Phase 9 is only
a short wiring step connecting the finished UI to the live API. Navigate
reference frames are not used for design work; follow the established
TripPilot UI patterns. Never copy another product's logo, photos, fonts, or
copy.

- **F1:** Frontend foundation, design tokens, themes and UI primitives.
- **F2:** Mock data layer, shared API client, run stream and stage progress;
  use `VITE_DEMO_MODE=1` for the offline frontend demo.
- **F3:** Landing page, global search, notification bell, keyboard
  shortcuts, cookie bar and cookie settings.
- **F4:** Public `/get-app`, `/about`, `/help`, `/contact`, `/privacy`,
  `/terms`, not-found and error screens.
- **F5:** Login modal and `/login`, `/signup`, `/forgot-password`,
  `/reset-password`, `/verify-email`. Phone and Apple sign-in remain
  disabled placeholders with explanatory tooltips.
- **F6:** Global offline banner and voice input controls, respecting
  browser support and reduced-motion preferences.
- **F7:** `/app` home plus stays/flights/events search modals, Who popover
  and date picker.
- **F8:** `/app/onboarding`, including reopening it from Set up my assistant.
- **F9:** `/app/trips`, `/app/trips/[id]` trip workspace with chat, map and
  itinerary.
- **F10:** `/app/chats`, `/app/chats/[id]`, sidebar chat flyout/search, and
  trip subpages (`ideas`, `itinerary`, `bookings`, `media`, `preferences`,
  `calendar`).
- **F11:** Share dialog, invite, public read-only `/share/trips/[token]`,
  booking handoff, mark-as-booked flow, receipt upload and booking drawer.
- **F12:** Places/guides routes (`/app/places/[id]`, `/app/inspiration`,
  `/app/inspiration/[slug]`, `/app/create`, `/guides/[slug]`), Agents and
  create-agent modal, Explore, Saved and collection detail, Updates.
- **F13:** Settings routes for profile, preferences, assistant,
  personalization, account, notifications and data.
- **F14:** Finish global interactions and responsive/accessibility states;
  connect cookie controls, offline feedback, voice input and shortcuts.
- **F15:** Full mock-data UI smoke suite, polish and acceptance gate for all
  required routes and key flows. No backend dependency; gate must pass
  before Phase 2.

## Definition of done for a phase

- `npm run check` passes (lint, tests, and production builds for each workspace).
- The phase's demo command runs and its gate passes.
- The diff is reviewed before committing.
- Commit with the phase name only after its gate passes.
- `docs/PROGRESS.md` updated: what was built, how to run it, known gaps.
- Stop and report. Do not continue to the next phase.

## Working rules for two people on one repo

- `main` only changes through pull requests. Protect `main` in GitHub with
  Settings → Branches (or a branch ruleset) before working in parallel.
- One person owns one phase at a time. Write the phase name and owner in
  `docs/PROGRESS.md` under "Current phase ownership" before starting.
- Always run `git pull` on `main` before creating a new phase branch.
- Each agent session starts with the project check prompt and ends with a
  commit and an update to `docs/PROGRESS.md`.

## Commit and repo hygiene

- Do not add co-author trailers, "generated by" notes, tool names, logos
  or trademark text to commits, code, comments, docs or the README.
- Do not create files for tool configuration inside the repository.
- Commit subjects name the phase only (for example `phase-F10: trip calendar`).

## Style

- ESM imports, named exports.
- Typed errors: `ValidationError`, `UpstreamError`, `GateFailure`.
- Log with pino. Include `runId` and stage on every log line.
- Keep files short, one agent per file.
- JavaScript only; no TypeScript and no Python for application code.
- UI uses TripPilot branding, open-license fonts, and licensed/free imagery.
  Do not change the existing frontend look, and do not use reference
  frames, screenshots or videos of other products for design work. Do not
  ship Mindtrip brand assets, copy, videos, photos, or downloaded fonts.

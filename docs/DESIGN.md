# TripPilot design and architecture

## Product

TripPilot is a chat-first AI travel planner. The product has two deliverables in one monorepo: a mock-first UI (`frontend/` with `VITE_DEMO_MODE=1`) and the same UI connected to a real API and agent pipeline. The mock server and real API share one event schema so the UI switches by environment flag.

The core value is traceability: itinerary items must reference real validated tool results, the budget is enforced, and a failed stage stops every later stage. Flight prices are test or fixture values and hotel prices are estimates; label them indicative/estimated.

## Stack

- JavaScript ESM, Node.js 20+
- Web: React 18, Vite, React Router, Tailwind CSS, Framer Motion, shared UI primitives
- Map: Leaflet with OpenStreetMap or CARTO dark tiles and attribution
- API: Fastify with Server-Sent Events
- Orchestration: LangGraph.js
- LLM: Gemini free tier behind a provider-neutral wrapper; provider and model are config values
- Contracts: shared Zod schemas in `shared/`
- Persistence: PostgreSQL with Prisma; Redis with BullMQ for queue/cache
- Auth: Auth.js; voice: browser Web Speech API
- Resilience: shared timeout/retry/circuit-breaker wrapper; pino logs; optional Langfuse
- Tests/tooling: Vitest, Supertest, Playwright, ESLint, Prettier, Husky, Docker Compose, GitHub Actions

Use free services only. Current API/free-tier availability can change: keep credentials optional where possible, cache aggressively, enforce per-run limits, and fall back to deterministic fixtures. Do not depend on Amadeus. Duffel test mode is not real inventory; no free live hotel-price API is specified.

## Settled implementation defaults

- Gemini free tier behind a provider-neutral LLM interface; provider and model are config values.
- Node.js 20+, JavaScript ESM; npm workspaces.
- Monorepo layout: `frontend/`, `backend/`, and `shared/`.
- Nominatim geocoding (identifying User-Agent, cache, roughly one request/second); Open-Meteo weather; OpenTripMap attractions with fixtures; OSRM light demo usage or OpenRouteService for routing.
- Flights and hotels use deterministic curated fixtures by default. Do not use Amadeus: the supplied project spec says it was decommissioned on 17 July 2026. Duffel test mode may be an optional replaceable flight provider; label its results indicative. Hotel prices are estimated.
- PostgreSQL/Prisma and Redis cache are run with Docker Compose when needed. BullMQ is a stretch goal; use a plain async run first.
- Every external provider is behind an interface with recorded fixture mocks. `DEMO_MODE=1` must use mocks only and make no network calls. Automated tests use the same deterministic mocks.

## Core pipeline and agents

Core agents: Transport, Stay, Weather, Attractions, Budget, Planner, Critic. Extension agents: Intent Router, Preference and Memory, Eats, Events (optional), Watch. Booking is out of scope; booking links leave the app.

Pipeline order:

1. Stage 0 validates input.
2. Stage 1 geocodes and checks route feasibility.
3. Transport, Stay, Weather, and Attractions run in parallel. Transport and Stay are critical and abort on failure; Weather and Attractions are optional and may degrade the result.
4. Budget computes totals and enforces the budget. Re-plan at most twice, then fail.
5. Planner uses only validated tool outputs and emits JSON referring to entities by ID.
6. Critic verifies items, timing, and costs against tool outputs; reject unsupported IDs and repair/re-plan only within the defined bounded loop, otherwise fail.

Every agent has Zod input/output schemas and returns `{ status, data, errors }`, where status is `ok`, `degraded`, or `failed`. Every external call uses a common timeout, retry-with-backoff, circuit-breaker, and cache path. A failed stage halts all later work.

## Shared run event contract

Mock and live modes must emit the same events, with types shared from `shared/src/schemas`:

- `run.started`: `runId`, request summary
- `stage.started`: stage name
- `stage.completed`: stage name, status (`ok`, `degraded`, `failed`), duration, short summary
- `message.delta`: assistant text chunk
- `places.found`: entities for map (`id`, `name`, `lat`, `lng`, `type`, `image`)
- `itinerary.ready`: validated itinerary JSON with entity IDs
- `run.completed`: status (`ok` or `partial`), totals, budget used
- `run.failed`: typed reason (`ValidationError`, `UpstreamError`, `GateFailure`), human message

## UI design direction

Landing page is light; signed-in app is dark with near-black surfaces and subtle borders. Use bold, tightly tracked display headlines, pill controls, generous rounded cards, quiet secondary text, and TripPilot branding. Use locally served Inter or Inter Tight files under the SIL Open Font License. Respect reduced-motion settings. Use only properly licensed/free assets and maintain credits. The existing TripPilot frontend defines the visual direction; do not change its look, and do not take design cues from another product's frames, screenshots or videos.

The landing page includes a compacting nav, cross-fading hero, sticky stacked Understands/Plans/Verifies cards, feature cards, destination guides, closing image section, footer, and dismissible necessary-cookie bar. The app includes an expandable icon rail, category tabs, home and search/onboarding flows, trip workspace (chat plus map and live stage progress), trip management, agents, Explore, Saved, Updates, and Inspiration. Create is optional in phase U6.

## Phase order and gates

Execute one phase at a time and stop for user review and approval at each boundary. Every phase starts with a short plan and waits for user approval. After implementation, run `npm run check`, inspect the diff, run the phase demo/gate, and commit with the phase name only if the gate passes. Do not prompt the next phase until then. The screenshot supplied by the user defines this ordering and gates where they are more specific than the earlier PDF plan.

### Phase 0–1: foundation

- **Phase 0 — Repo foundation:** `npm run check` passes and invalid environment configuration fails fast.
- **Phase 1 — Zod contracts:** five invalid requests are rejected with clear errors.

### Frontend Track F1–F15 (after Phase 1, before Phase 2)

Build every route using mock data before any agent work. Complete F1 through F15 under the same plan/approval, implementation, diff review, check, demo/gate, and phase-named commit loop. **Do not start Phase 2 until the F15 gate passes.** The Vite web demo uses `VITE_DEMO_MODE=1` and requires no keys or backend. Phase 9 is a short wiring step that connects the finished frontend to the live API.

| Phase | Scope                                                                                      |
| ----- | ------------------------------------------------------------------------------------------ |
| F1    | Web foundation, design tokens, themes and UI primitives                                    |
| F2    | Mock data layer, API client, mock run stream and stage progress                            |
| F3    | Landing, global search, notification bell, shortcuts, cookie bar/settings                  |
| F4    | `/get-app`, `/about`, `/help`, `/contact`, `/privacy`, `/terms`, 404/error                 |
| F5    | Login/signup/password reset/email verification; phone and Apple disabled with tooltips     |
| F6    | Offline banner and voice input controls                                                    |
| F7    | `/app` home, stays/flights/events modals, Who popover, date picker                         |
| F8    | `/app/onboarding`, including reopen from assistant setup                                   |
| F9    | `/app/trips`, trip workspace with chat, map and itinerary                                  |
| F10   | Chats, sidebar chat flyout/search, trip subpages                                           |
| F11   | Sharing, read-only public trip view, booking handoff/drawer and receipt upload             |
| F12   | Places/guides, create, Agents, Explore, Saved/collections and Updates                      |
| F13   | Profile, preferences, assistant, personalization, account, notifications and data settings |
| F14   | Global interactions, responsive/accessibility and browser-support states                   |
| F15   | Full mock-data route/flow smoke suite, polish and acceptance gate                          |

Build every screen from established TripPilot patterns and the shared design tokens. Never copy another product's layout, motion, logo, photos, fonts, or copy, and never work from reference frames, screenshots or videos of other products.

Required route map:

- Public: `/`, `/get-app`, `/about`, `/help`, `/contact`, `/privacy`, `/terms`, not-found and error pages.
- Auth: login modal; `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`.
- Onboarding: `/app/onboarding`.
- App home/search: `/app`; stays, flights and events dialogs, Who popover and date picker.
- Chats: `/app/chats`, `/app/chats/[id]`, sidebar chat flyout/search.
- Trips: `/app/trips`, `/app/trips/[id]`, plus `/app/trips/[id]/ideas`, `/itinerary`, `/bookings`, `/media`, `/preferences`, `/calendar`.
- Sharing: share dialog/invite and `/share/trips/[token]` read-only page.
- Bookings: provider handoff, mark booked, receipt upload and booking drawer.
- Places/guides: `/app/places/[id]`, `/app/inspiration`, `/app/inspiration/[slug]`, `/app/create`, `/guides/[slug]`.
- Plan a trip: `/app/plan` (the request form and live pipeline).
- Explore/Saved: `/app/explore`, `/app/saved`, collection detail.
- Updates: `/app/updates`.
- Settings: `/app/settings/profile`, `/preferences`, `/assistant`, `/personalization`, `/account`, `/notifications`, `/data`.
- Global: global search, notification bell, shortcuts, cookie bar/settings, offline banner and voice input.

### Phase 2–8: backend and gated pipeline

- **Phase 2 — Tool layer:** circuit breaker opens; mocks work offline.
- **Phase 3 — LangGraph gates:** Atlantis stops the run and causes zero downstream calls. Before writing graph code, read current official LangGraph.js docs.
- **Phase 4 — Parallel agents:** five-case failure matrix passes.
- **Phase 5 — Budget loop:** loop is capped at two re-plans, then returns a clear failure.
- **Phase 6 — Planner (LLM):** one repair attempt, then reject; prompt is grounded in validated tool output.
- **Phase 7 — Critic:** fake hotel is caught as `UNKNOWN_ENTITY`.
- **Phase 8 — API and persistence:** live stream works, stages are stored, and resume works.

The backend and agents run behind the same event contract already used by the mock frontend.

### Phase 9–11: demo-ready product

- **Phase 9 — Live UI wiring:** connect the already finished mock UI to the live API/event stream; a failed stage greys out all later stages.
- **Phase 10 — Evaluation:** 24-case report compares baseline with critic.
- **Phase 11 — Docker, CI, README:** clean clone runs in `DEMO_MODE`; CI is green.

## Evaluation and honest limitations

Keep 20–30 trips covering invalid inputs, infeasible routes, critical/optional agent failures, low budgets, planner hallucination injection (including a fake hotel), and the Bengaluru-to-Goa 3-day ₹15,000 happy path. Report gate accuracy, expected-status rate, hallucinations caught, run time, and tokens per run based on real measurements only. UI smoke flows cover landing scroll, login, onboarding, mock run, and trip workspace.

State plainly that flight fares are test/fixture and hotel prices estimated (indicative only), free API tiers constrain coverage/rate/accuracy and may change, shared public endpoints require low request volume and caching, booking is external, and event coverage is uneven.

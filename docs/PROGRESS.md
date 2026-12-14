# TripPilot phase progress

## Research navigation

Explore, Dining, Weather and Stays have dedicated pages in the sidebar and
the mobile More menu. Each page submits directly to the research endpoint.
Agents contains scheduled watches. New Chat still supports research
follow-ups, and result maps, saved places and planner links are shared.
Expanding the desktop sidebar leaves rows at the same vertical position so
the compact icons remain safe to click.

## Travel assistant and independent specialists

New Chat sends questions to Fastify and retains the destination for follow-ups.
Attractions, dining, weather and accommodation reuse the trip graph's specialist
agents without creating an itinerary. Common requests route by keywords. An
available local Ollama instance can classify unclear requests within eight
seconds. The classifier selects tools and never supplies travel facts.

Research includes data sources and elapsed time. Travelers can inspect and save
mapped places, open the planner with the destination, and set a rain watch
from a forecast. Existing saved trip notes remain readable in trip history.
The new conversation stays in the current tab.

Outside the local attraction catalogue, the agent can discover named places
through Photon without a key. The browser rehearsal returned six sourced
attractions each in Lisbon and Tokyo, a Tokyo Open-Meteo forecast on follow-up,
and six mapped hotels in Jaipur. Nominatim province and prefecture matches
are accepted as regional results, and Photon can also run after an empty
primary lookup. The results and Leaflet map were checked at desktop and mobile
widths.

## Trip utilities

Saved trips show recorded daily temperatures, precipitation and forecast
provenance. From the same panel travelers can start setting up a rain watch
with the destination and trip dates filled in. Calendar export is linked from
the trip overview, and a selected stop opens at its coordinates in OpenStreetMap.
These controls reuse the saved trip and add no initial provider requests.
On a fresh browser, the API client waits for the first response to establish
the visitor cookie before sending queued calls. This keeps trip creation and
the progress stream under the same owner without an extra request.

Local browser rehearsal: New Delhi to Jaipur, 16–19 December 2026. The
progress stream returned HTTP 200. Open-Meteo supplied readings for all four
days, and the rain watch logged a fresh forecast with no qualifying rain
and zero alerts. The itinerary finished in 75.5 seconds using the labeled
deterministic fallback after Ollama hit its 60-second scheduling deadline.
Lint and production builds passed. The local gate passed 318 tests with
the optional PostgreSQL test skipped and all 24 fixture evaluation cases passed.

## Trip map and workspace controls

The map uses TripPilot's existing Leaflet interface with OpenStreetMap tiles.
Travelers can filter pins to the active day, choose a place from a stop picker,
and fit the map to visible pins. Maps without coordinates show an empty state
instead of using a default city. Duplicate map attribution was removed.

The trip workspace now shows places and the itinerary. The note composer and
scenario buttons were removed from the workspace. Existing notes remain in
Chats, and the sample execution remains accessible from the preview.

## Live data coverage

The planner keeps the valid daily Open-Meteo readings for trips that extend
past the forecast window. Hotels from Photon are shown when a destination
has no catalogued stay estimate. Hotel identities and links remain separate
from the trip's priced total. If city lookup times out and the local catalogue
cannot resolve the city, Photon can return context-matched alternatives.

The Bhopal live run for 28 December through 1 January returned weather for
28 December and six mapped hotels. Live event listings remain optional via
the server-side Ticketmaster key. Without it, the events panel links to a
search for the destination and dates.

## Trip workspace polish

Saved trips display the itinerary by default on mobile. Maps, local events,
and agent history open separately. Replanning uses the trip's details as
inputs for a new run, and the original itinerary keeps its original dates
and destination.

The trip page uses saved stage completions for finished runs and streams only
active runs. Its stage request keeps one research snapshot alongside the
earlier timings. Booking, document, and preference data loads on its own page
instead of populating counts on trip navigation tiles. Notes in the current
browser open without reloading the owner's trip list.

## Food research and local events

Food research is an optional deterministic LangGraph branch that queries mapped
restaurants through Photon. A four-day Jaipur test on the live Fastify server
returned six source-linked restaurants in about one second. The existing meal
allowance was ₹2,400, and itinerary scheduling used its labeled deterministic
fallback. The events endpoint returned an unavailable state without asking for
credentials.

## Live site audit

- The planner uses entered cities and budget. The hosted frontend links to a
  separately labeled sample execution. Watches shows a single live rain form
  and can carry over the city and dates from a trip the user planned.
- A reopened run displays its persisted execution trace. Trip Ideas uses the
  viewed trip's research and labels manually added prices as unestimated.
- Itinerary views show recorded times or flexible times, and the local planner
  lists checkout and distinguishes charges already included in the stay.
- The API-backed browser sweep covers route rendering. A separate non-demo
  Bengaluru to Mysuru run finished with a deterministic itinerary and saved
  stages. Its scheduled Open-Meteo scan returned a clear forecast. Sparse
  attraction coverage remains when no catalogue or optional provider covers a
  destination. The hosted frontend does not run Fastify or Ollama.

## Classroom demo visibility

The planner shows named agent stages while a trip runs. The hosted browser demo
replays the Bengaluru to Goa sample, while local Fastify runs the requested trip.
Watches includes a Jaipur rain example, and transport and booking cards wrap
their contents at narrow widths.

A local Jaipur run on December 14 used Ollama `qwen2.5:3b` and completed in
43.05 seconds, including 39.84 seconds for the planner stage. A separately
scheduled Open-Meteo scan at 06:45:47 IST forecast no rain over the threshold
and created zero alerts. See the [classroom demo steps](../README.md#classroom-demo).

## Repository cleanup

Removed unused modules, the internal `/dev/ui` showcase, legacy phase demo
scripts and the old copy inventory. The entries below record when those items
were originally added. The [README](../README.md) lists the current run modes
and setup commands.

Gate passed with lint, 305 Vitest tests, workspace production builds, 24
fixture evaluations, and 53 Playwright tests (48 browser-only and 5 backed by
Fastify in demo mode). The optional PostgreSQL test was skipped.

## December 2026 watch integrity update

Rain watches use destination-local Open-Meteo precipitation and store scan
outcomes, source and retrieval time. The former fixture-based flight and
attraction alert checks are retired. The browser demo still shows explicitly
labeled samples. See [the watch audit and Chrome QA steps](WATCHES.md) for
current behavior. The earlier watch phase below records the pre-fix behavior.

## Trip note composer

- The trip workspace composer uses a full-width, fixed-height textarea with a
  footer with the character count on the left and Save note on the right.
  It shows saving, saved, and retry feedback using the existing note storage.
- Open a trip's Chat panel to use the composer. Checked width, alignment,
  maximum length, long-text wrapping, and saving across reloads in Chrome at
  1440, 900, and 375 px. Lint, 299 tests, and production builds passed.

## Local Ollama stabilization

Measured on the 8 GB Mac with Ollama 0.22.1 and `qwen2.5:3b`. The
before-and-after model calls used the same Jaipur catalogue and forecast
fixture. The browser run below used live public data. Server timing columns
come from the [Ollama chat API](https://docs.ollama.com/api/chat).

| Trial                                               | Wall time | Model load | Prompt evaluation | Generation | Input / output tokens |
| --------------------------------------------------- | --------: | ---------: | ----------------: | ---------: | --------------------: |
| Original, model initially unloaded                  |   22.33 s |    14.80 s |            1.46 s |     3.83 s |             463 / 134 |
| Original, warm repeated request                     |    6.51 s |     0.30 s |            0.05 s |     3.92 s |             463 / 134 |
| Compact, first request with the 2,048-token context |    4.89 s |     1.38 s |            0.59 s |     1.14 s |              179 / 38 |
| Compact, warm repeated request                      |    1.72 s |     0.07 s |            0.04 s |     1.04 s |              179 / 38 |

Cold loading alone nearly exhausted the 15-second deadline used in earlier
verification. With the original request, two simultaneous warm calls returned
after 6.08 and 11.72 seconds. Each benchmark trip used one model call. Earlier
Docker runs that reached 45 seconds did not record the Ollama timing breakdown,
so their cold load versus queue time cannot be recovered.

The compact request replaces full weather rows and string attraction IDs with
rain-day numbers and a positional array of day assignments. The prompt fell
from 1,098 to 436 bytes on the fixture. Ollama gets one attempt per trip, with
a 60-second total deadline, one running request and one queued request per
API process. The deterministic assembler still applies source IDs, costs, and
lodging. The existing critic still validates the result.

Chrome completed Jaipur run `run-69e8ea58-9b9c-4e07-bb0b-b009bc821d3f` in
7.21 seconds from submission to the visible result. The planner stage took
3.32 seconds. Its persisted trace records one call, 178 input and 38 output
tokens, and Ollama as the source. The critic passed and the saved trip
reopened. The generated schedule assigned Hawa Mahal and Albert Hall Museum
to day one, Jantar Mantar to day two, Amber Fort to day three, and City Palace
to day four. The run used Nominatim and Open-Meteo. A separate browser run
with an unreachable Ollama server showed the deterministic fallback and still
opened a four-day plan.

The disposable n8n demo also completed a four-day plan, using the fallback
after a 60.97-second planner stage. Ollama's server log showed 1.2 GiB free
with no free swap, then a canceled request while it was still waiting for
the model runner to start. This reproduced a model-load deadline in Docker.
The browser run is the verified live-model demo on this host.

Lint, all workspace production builds, 297 tests, and 24 evaluation cases
passed. The full Vitest rerun used two workers and a 20-second test-runner
deadline after existing tests hit their five-second deadline on this host.
The application timeout was unchanged during those checks.

## Automatic city lookup

- Both the trip form and the n8n webhook accept city names and optional
  geographic qualifiers. Fastify uses keyless Nominatim with an exact
  catalogue fallback. LangGraph passes the resolved coordinates to travel
  tools. Ambiguous cities return named choices, and unresolved cities stop
  before research takes place.
- Chrome completed New Delhi to Jaipur using Nominatim and live weather, and
  reopened the saved itinerary. The published n8n webhook returned a Jaipur
  itinerary, a 400 for invalid inputs, and a 409 with Springfield choices.
  The verified plans used the deterministic itinerary when Ollama timed out.
- Lint, 294 tests, production builds, and all 24 evaluation cases passed.
  The browser location-choice regression also passed. A separate API test
  checks that a different nearby city sends its own coordinates to both
  weather and attractions without loading the Jaipur catalogue.
- See the [setup and webhook example](../README.md#run-the-n8n-jaipur-demo) and
  the [lookup and fallback design](ARCHITECTURE.md#city-resolution).

## Local AI planning

- Extended the existing React, Fastify and LangGraph planning path on
  `codex/local-ai-planning`. Ollama `qwen2.5:3b` schedules curated stops.
  Deterministic specialists supply places, weather, accommodation and transport
  estimates. The budget and critic gates verify the assembled itinerary.
- The browser shows actual stage events, the finished plan and source labels.
  Live, cached, sample and unavailable data are explicit. Provider failures can
  lead to a checked partial plan. The importable n8n workflow runs the same API.
- Verified the Jaipur itinerary in Chrome with local Ollama and live
  Open-Meteo, including reopening the saved trip. Verified n8n import and a
  completed partial run with public travel requests disabled.
- Gate passed with two test workers on this host. Lint, all 287 tests, workspace
  production builds and the 24-case evaluation passed. Coverage includes active
  SSE, owner scoping, output contracts, cache provenance and provider failure.
- Run with `npm run dev` or `npm run demo:n8n`. See the
  [architecture and data provenance](ARCHITECTURE.md). Fare and stay values are
  estimates. The return leg, live inventory, opening hours and ticket prices
  remain unverified.

## Repository cleanup

- Removed the private study material and planning documents: `Inspiration/`, `References/` and both build-spec PDFs.
- Removed the screenshot and visual-baseline material: `screenshots/`, `docs/visual-baseline/` (68 tracked baseline images plus their README and comparison notes), the capture/compare scripts (`scripts/capture-visual-baseline.js`, `scripts/compare-visual-baseline.js`, `scripts/p3-capture.mjs`, `scripts/p3-diag.mjs`), `tests/e2e/restoration-screenshots.spec.js`, and the `visual:baseline` / `visual:compare` scripts and lint/docker ignore entries that pointed at them.
- Removed local tool and generated state from the working copy: `.freebuff/`, `.cloud-attachments/`, `.pgdata/`, `test-results/`, the root `eval/` report output, and `backend/storage/` uploads. Build and report output (`dist/`, `playwright-report/`) stays ignored and is not committed.
- Gate after cleanup: `npm run lint` clean, `npm run build` passes for shared, backend and frontend, `npm test` runs 53 files / 275 tests (six files hit the 5s timeout under host load and all pass when run alone), and `npx playwright test` passes 30 tests.

## Phase 11 – Docker, CI, README & Demo Mode

- Both images build from the repository root (`docker build -f backend/Dockerfile .`), because the API and the web app import the `@trippilot/shared` workspace; the earlier per-package Dockerfiles could not resolve it and their `COPY backend/…` paths were wrong for their own build contexts.
- `backend/Dockerfile`: Node 22, `npm ci`, `prisma generate` at build, `prisma migrate deploy` then the server at start, non-root `node` user, exposed 3000. `frontend/Dockerfile`: root build stage (default `VITE_DEMO_MODE=1`), nginx runtime. `frontend/nginx.conf` serves the SPA with an `index.html` fallback, caches `/assets/`, and proxies `/api/` to the `api` container with buffering off so run-progress SSE frames arrive live.
- `docker-compose.yml` runs `api`, `web`, `postgres` (16) and `redis` (7) with healthchecks and a media volume. It sets its own `DATABASE_URL` and `REDIS_URL` and no longer reads `.env`, so a hosted Supabase URL in a developer's `.env` cannot leak into the demo stack.
- `.github/workflows/ci.yml` is now one job that actually runs: Node 22, `npm ci`, lint, test, build every workspace, `npm run eval`, and a report-only `npm audit`. The old workflow's `setup` job did nothing, `npm test -- --coverage` needed a coverage provider that is not installed, `npm run build --workspace frontend` used the wrong workspace name (it is `@trippilot/frontend`), and its seed job required a database that the job never started.
- `scripts/seed-demo.js` now refuses to run without `DATABASE_URL` and uses `prisma migrate reset --force` plus `prisma db seed` against `backend/prisma/schema.prisma`. It no longer calls `scripts/load-demo-runs.js`, which never existed.
- `vercel.json` builds only the Vite workspace (`outputDirectory: frontend/dist`) and rewrites every path to `index.html`. With `VITE_DEMO_MODE` unset the hosted build uses the offline mock client, so the deployment is a working demo with no API beside it; `docs/DEMO.md` and the README explain how to point it at a hosted API instead.
- Scheduler robustness: a configured but unusable Redis no longer kills the API. BullMQ's queue/worker error events are handled and a failed start falls back to the in-process watch timer, with a warning log. `backend/src/watch/watch.test.js` covers the fallback.
- Docs: `docs/DEMO.md` corrected (API on 3000, not 4000; Node 22; compose commands; reseed; Vercel note), and the README gained a Docker section, a deploy section and the real CI badge URL instead of the `YourRepo` placeholder.
- Two container bugs were only findable by building: the image never copied the root `prompts/` directory, so the API crashed at boot on `ENOENT /app/prompts/planner.v1.md` after its migrations had applied; and the published host ports collided with a local Postgres on 5432 and another project's Redis. The API image now copies `prompts/`, `POSTGRES_PORT` defaults to 5433, `API_PORT`/`WEB_PORT` are overridable, and Redis publishes no host port (it is only used inside the compose network).
- Phase 11 gate: `npm run check` passes (lint clean, 53 files / 268 tests, shared/backend/frontend builds), `npm run eval` passes 24/24, and the Playwright suites pass (38 demo, 3 live). The Docker stack was built and run for real: both images built, `docker compose up` brought Postgres, Redis, the API and nginx up healthy with the API on the Prisma repository, `docker compose logs api` showed `"scheduler":"bullmq"` and `watch scheduler started on Redis` (the first working Redis queue run), a plan posted through nginx at `/api/trips` finished `complete` with 11 stage rows in Postgres, `redis-cli keys` held the `bull:trippilot-watch:watch-tick-repeat` job, and `npm run seed:demo` seeded 6 guides with 30 guide places. Live API check with the developer's own `.env` (no values read): `POST /api/trips` → `status: complete`, and `GET /api/settings/profile`, `PUT /api/settings/preferences`, `/api/guides`, `/api/data/export`, `/api/events`, `/api/trips`, `/api/saved` all returned 200.
- Known gaps: the `.env` Supabase database answered `P1001` and no local Redis exists on the host, so the Postgres and Redis paths were exercised only through the compose containers. `vercel.json` is deployed but the hosted page cannot be reviewed while Vercel Authentication protects it. `ioredis` is now a backend dependency so the BullMQ queue can connect at all, but with no Redis server here the queue path is still unexercised; an unusable Redis falls back to the inline timer within 5 seconds instead of leaving the boot sequence waiting. Vercel hosts the static demo only.

Use this log to record each phase only after its demo/gate passes and its phase-named commit is created. Include the gate result and any remaining issue. Do not begin the next phase without the user's explicit go-ahead.

## Current phase ownership

- Research navigation on `codex/research-navigation`.

- Travel assistant and independent specialists on `codex/standalone-research`.

- Trip utilities on `codex/trip-utilities`.

- Repository cleanup on `codex/repo-cleanup`.
- Demo readiness on `codex/demo-readiness`: implementation and verification
  complete, pending review. Existing trip views enforce owner and collaborator
  permissions; old trips can reopen; guides link to a prefilled planner;
  rain and new-places watches take a city name. The unfinished Live Trip
  screen is removed, trip hiding and sample contact behavior are labeled
  accurately, heavy screens load on demand, and API readiness checks storage.
  Gate: `npm run check` (279 tests), `npm run eval` (24 cases), and
  Playwright (32 offline, 4 API-backed). Compose config validates, but the
  Docker daemon was not running; Postgres and Redis were not exercised.
  Production accounts and cross-device trip editing remain out of scope.
- Phases E4b–E8 and Phase 11 are complete on
  `phase-events-refactor` and merged to `main` for the hosted demo. A
  repository cleanup (study material, screenshots and scratch tooling
  removed) is on `cleanup-repo`.
- Completed on branch `phase-E7-watch-agents` (not merged; contains E5, E6 and
  E7): Phase E7.
- Phases P1–P4 (copy, visual consistency, honest product details) are complete
  and merged on `main`.
- Completed and merged on `main`: Phases 0, 1, F1–F15, M, R1–R5, scope
  cleanup, Phase 2, Phase 3, Phase 4, Phase 5, Phase 6, Phase 7, Phase 8,
  Phase 9, Phase 10 (evaluation harness), and P1–P4.

## Current state

- Phase E7 (sharing, bookings, media, receipts, events) complete on `phase-E7-watch-agents`. Sharing: `TripShare` holds a random 24-character public token that can be revoked, and `TripInvite` stores an email with a viewer or editor role; `Run.ownerId` scopes a trip to the browser that created it. `GET /api/share/trips/:token` answers with `publicTripSchema` — origin, destination, dates, travellers, itinerary and cost only, never notes, emails or confirmation codes — and 404 for an unknown or revoked token. No email provider is configured, so an invite returns an `invitePath` and the dialog says sending email is not set up. Bookings: `Booking` with idea/planned/booked/cancelled status and a manual or receipt source; the owner and editors can write, viewers read only (403), and non-members get 404. The screen states that TripPilot never books on the traveller's behalf. Media: multipart uploads with a type whitelist (JPG, PNG, WEBP, GIF, PDF) checked against the file's magic bytes and a 5 MB cap; bytes go under `MEDIA_ROOT` (`backend/storage/media` by default, gitignored) and are served only to trip members. Receipts: `POST /api/receipts/extract` reads an image or PDF into provider, date, amount, currency and confirmation code using Gemini vision when a key is set and a deterministic fixture in demo mode; the upload is never stored or logged, and the traveller confirms the parsed fields before they become a `booked` booking with `source: "receipt"`. Events: `GET /api/events?city=&from=&to=` uses Ticketmaster Discovery when `TICKETMASTER_API_KEY` is set and fixtures in demo mode, and always returns an honest note when the list is empty or the search is unavailable. Ticketmaster also had no key here, so fixtures answered the live check. Gate: `npm run check` passes (lint clean, 51 files / 247 tests, shared/backend/frontend builds). Verified against Postgres with the restarted API: the share link rendered the Goa plan in an incognito window, reloading after revoke showed "This shared trip is no longer available", a PNG upload returned 201 and downloaded byte-for-byte while a text upload answered 415, the sample receipt extracted and became a booked/receipt booking, and events returned the two Goa fixtures. One bug was found and fixed there: `publicTrip` now serialises the `Date` timestamps Prisma returns (the memory store gave strings). Known gaps: the live Gemini vision path is covered only by the mock (no key here); invites cannot be emailed; there is still no Redis, so watch scheduling stays inline; uploaded files live on local disk, so another environment starts with none; the receipt and media screens were exercised through the API, not clicked through in a signed-in browser.
- Phase E6 (watch agent, agents screen and updates) complete on `phase-E6-watch-agents`: Prisma gained `Watch` (owner, kind, label, trip, schedule, interval, status, target, baseline, cursor, last slot, last check, last error) and `Update` (owner, watch, kind, title, body, data, read, a unique `dedupeKey` for idempotency). Three checks live in `backend/src/watch/checks/`: flight price re-queries the flights tool and notifies only on a real drop against the stored baseline (never on an unchanged price), a rain alert fires when any trip day's forecast is above `WATCH_RAIN_MM_THRESHOLD` (default 2 mm), and new places diff the attractions result against the ids already seen. Creating a watch takes one reading to seed the baseline or seen-places cursor without writing an update, so the next run reports a real change. `backend/src/watch/runner.js` runs due watches once per schedule slot (idempotent `lastSlot`), records `lastCheckedAt`/`lastError`, and writes updates through the store's unique dedupe key; `backend/src/watch/budget.js` enforces one global cap on provider calls per UTC day (`WATCH_DAILY_CALL_CAP`, 500) and the service enforces `WATCH_MAX_ACTIVE` (5) per visitor with a 409 `WATCH_LIMIT`. Schedules are daily or weekly, with `intervalMinutes` accepted only when `DEMO_MODE=1` for a 1-minute development check. `backend/src/watch/scheduler.js` starts a BullMQ repeatable job (`watch-tick-repeat`, `repeat.every = WATCH_TICK_MS`) when `REDIS_URL` is set and otherwise an inline timer with the same tick; `server.js` starts it after listening and stops it on close (`WATCH_SCHEDULER=off` disables it). API: `GET/POST /api/watches`, `PATCH /api/watches/:id` (pause/resume), `DELETE`, `GET /api/watches/:id/results`, `GET /api/updates`, `GET /api/updates/unread-count`, `POST /api/updates/:id/read`, `POST /api/updates/read-all`, plus demo-only `POST /api/watches/run`. Frontend: `/app/agents` (create, pause/resume, delete, per-watch results) and `/app/updates` (list, mark one/all read), both in the sidebar; the header bell reads the same updates query with a 60-second refetch so its badge equals the unread count. `npm run demo:watch` prints a price drop and a rain alert from a fake clock. Gate: `npm run check` passes (lint clean, 45 files / 228 tests, shared/backend/frontend builds) and `prisma validate` passes. Live on restarted `npm run dev`: created a flight and two rain watches in `/app/agents`; the scheduler's next tick wrote "Rain near 15.50, 73.80: rain on 1 day" (2026-11-26, 2.4 mm), the bell showed a 1 badge with "Updates, 1 unread", `/app/updates` showed the same one unread, and marking all read cleared the badge to 0. Known gaps: no Redis here, so the BullMQ repeatable path is covered by a job-option test but not run against a live Redis (the inline scheduler ran); no database, so the two models are validated but not migrated; the static flight fixtures never change, so the price-drop path is proven by the fake-clock tests and the demo rather than in the browser; a watch follows one browser's visitor cookie, not an account, and delete/pause were exercised in tests rather than by hand. `bullmq` is the one new backend dependency this phase.
- Phase E5 (saved, collections, inspiration and guides) complete. Prisma gained `SavedPlace`, `Collection`, `CollectionItem`, `Guide` and `GuidePlace`, and both repositories (in-memory and Prisma) implement the same owner-scoped library. Ownership comes from a signed, HTTP-only `tp_visitor` cookie minted per browser (`backend/src/api/identity.js`, `SESSION_SECRET`); foreign collections and drafts answer 404 so ids do not leak. API: saved places (`GET/POST/DELETE /api/saved`), collections (`POST/PATCH/DELETE`, add/remove item, `reorder`, `share`, public `GET /api/collections/shared/:token`), guides (`GET /api/guides`, `/api/guides/search`, `GET /api/guides/:slug`, `POST`, `PATCH`, `POST …/publish`, `POST …/save`). Six original seeded guides (Goa, Hampi, Jaipur, Kochi, Varanasi, Udaipur; five real-coordinate places each) live in `backend/src/api/guides-seed.js` and are seeded into Postgres by `npm run db:seed`. Every write body goes through Zod with tags and control bytes stripped and length caps, and the UI renders text only. Frontend: `/app/saved` (places, collections, rename, reorder, share link, remove), `/app/inspiration` with search and one-click save of a guide's places, `/app/inspiration/:slug`, `/app/create` (draft, edit, publish/unpublish) and the public `/guides/:slug`; Saved, Inspiration and Create are in the sidebar and mobile menu. Gate: `npm run check` passes (lint clean, 43 files / 217 tests, shared/backend/frontend builds); `prisma validate` passes. Live check on restarted `npm run dev`: /app/inspiration listed the six guides, saving the Goa guide showed 5 places in /app/saved and they survived a full page reload, a draft guide created in /app/create returned “Guide not available” in a separate incognito tab, and after Publish the same public URL rendered it (API re-check: stranger 404 while draft, 200 after publish). Known gaps: no database was available here, so the Prisma models are validated but no migration has been applied and the gate ran on the in-memory repository (data survives a page reload, not a server restart); the visitor cookie is per browser, not per account, until real backend auth exists; sharing a collection only produces its public API link (no read-only page); the guides are hand-written and their opening hours/advice are not verified.
- Phase E4b (more transport options) complete: the transport agent now offers every mode the route actually supports — flight (fixtures, indicative), train, bus, cab, self-drive, ferry and train-plus-cab — from hand-edited tables in `backend/src/agents/transport/config.js`, with road distance from OSRM and a great-circle × 1.25 fallback. Every option carries `priceIsEstimate` and a `source` naming its table. Feasibility lives in code: flights only between airport cities, trains and buses only with known coverage, ferries only on the listed routes (Mumbai–Alibaug, Port Blair–Havelock), self-drive only under 600 km; unknown cities get road options only. `ranking.js` labels up to four picks (cheapest, fastest, most comfortable, best value); the budget stage honours the traveller's `preferredModes` and prices local transport per day from the city-tier table (shown as `localTransport` in the breakdown); the critic adds `MODE_NOT_FEASIBLE`. UI: mode chips in the plan builder, the Getting-there modal and Settings → Preferences; a Getting there card row on the trip (mode icon, duration, cost, Estimated badge, source table, chosen marker); a mode icon on each travel leg; Why this? now names the mode and the price table. Gate: `npm run check` passes (lint clean, 42 files / 210 tests, shared/backend/frontend builds). Live `npm run dev` run Bengaluru → Goa showed 7 options — two flights, train, train + cab, bus, cab and self-drive, no ferry — each card labelled Estimated with its table, and the budget chose the 3AC train within a ₹40,000 budget. Known gaps: ferry coverage is just the two table routes; self-drive is capped at 600 km; no timetable or seat availability is claimed, and table-built modes show typical-window departure times as estimates.
- Phase 10 (evaluation harness) aligned with the spec: rebuilt the eval so `npm run eval` runs exactly **24 deterministic fixture cases** with the required category split (invalid-input 6, unknown-or-infeasible-place 4, critical-agent-down 3, optional-agent-down 3, budget-too-low 3, hallucination-injected 3, happy-path 2). Each case is now `{ id, category, request, mockFailures, expected: { finalStatus, failedStage?, errorCode? } }`. The runner drives the real graph with mock tools/LLM, runs cases with a concurrency limit, and adds a **critic-disabled baseline** (`runPlan({ skipCritic: true })`, which omits the critic/revise-plan nodes so the fabricated itinerary flows straight to finalize). The report writes `eval/report.md` + `eval/report.json` (root `eval/`, gitignored) with: overall pass rate, per-category pass rate, **gate accuracy** (early-gate cases that stopped with zero downstream provider calls), hallucinated items injected vs caught by the critic, average run time, average LLM calls per run, and the **before/after baseline** (fabricated items reaching the plan without the critic vs with it). `npm run eval` exits non-zero when the pass rate is below a configurable threshold (`EVAL_THRESHOLD`, default 90%). `npm run eval:live` (off by default, needs `DEMO_MODE=0` + `LLM_API_KEY`) runs the 5 `liveModeCases` against the real LLM and writes `eval/report-live.{md,json}` separately. Gate: `npm run eval` → 24/24 pass (100%), gate accuracy 100% (10/10), 3/3 invented items caught by the critic, **baseline 3 reach the plan without the critic and 0 with it**; `npm run check` passes (lint clean, 41 files / 198 tests, shared/backend/frontend builds). Numbers measure pipeline logic on mocked data, not real-world LLM quality — quoted as a 24-case deterministic evaluation set. Known gap: the live suite is wired but unrun here (no real `LLM_API_KEY`).
- Phase P4 (honest product details) complete: replaced the template `/privacy` and `/terms` pages with plain, accurate text describing what the app actually stores (account email and hashed password, HTTP-only session cookie, single-use verify/reset tokens, trips, notes, assistant profile and confirmed preferences) and what stays in browser local storage in the offline demo, plus the third-party map/weather/places/routing/model services that receive destination and dates; both are marked "Reviewed by: not yet" and flagged in `docs/COPY.md` as drafts needing counsel. Added a first-run product tour (`frontend/components/onboarding/product-tour.jsx`): four short, skippable steps (plan from real details, every place checked, make it fit you, keep everything together) shown once per browser via a `trippilot.tour.v1` localStorage flag, mounted on `/app`, styled with tokens in `globals.css`, and covered by `product-tour.test.jsx` (first visit, step-through marks done, not reshown, skippable). Made price honesty explicit: the booking handoff drawer now states it opens the provider's own site in a new tab, that the provider sets its own price/availability/terms, and that TripPilot takes no payment, and the plan-page note now reads "Flight and stay prices are sample estimates, not live quotes" (removed the banned word "fixtures"). Finished metadata: `index.html` gained `og:type`/`og:site_name`, Twitter card tags and an apple-touch-icon, and the privacy/terms route titles dropped "template"; 404 and error pages were already finished and on-brand. Rewrote `README.md` with what it is (a planning tool, not a booking engine), honest limits (sample/test prices, estimated hotel totals, mocked-data evaluation), 5-minute setup, a scripts table, config notes and a `docs/demo.gif` placeholder with an explicit note to record one. Gate: `npm run check` passes (lint clean, 40 files / 194 tests, shared/backend/frontend builds); banned-words test still green. Known gap: `docs/demo.gif` is a placeholder, not a real recording, and both legal pages still need a human legal review.
- Phase P3 (visual consistency audit) complete: enforced one spacing scale (4/8/12/16/24/32/48/64 via `--space-*`), anchored a 6-step headline type ramp (display-1/2/3 + heading-1/2/3) with fixed weight/line/tracking and snapped the ~20 ad-hoc `clamp()` headlines onto it, and applied the anti-touch recipe (letter-spacing -0.015em, word-spacing 0.08em, line-height 1.05) to the hero and large headings so letters/words no longer touch. Snapped raw small `font-size` px to their equal-value tokens (zero visual change). Consolidated to one icon set (Lucide, stroke 2 = `--icon-stroke-width`), one radius per component family (one-off px radii mapped to `--radius-*` tokens), one shadow style (ad-hoc shadows mapped to `--shadow-elevation-1..4`), and flattened all non-hero gradients (home action cards, assistant orb, image scrims) to solid token surfaces. Unified main-page containers to `--max-width-xl` and fixed the header height split (signed-in header 68->70 = `--header-height-desktop`; mobile app header -> `--header-height-mobile`). Fixed a pre-existing bug where `/app/settings/*` had no stylesheet and `plan-page.css` was never imported: added `frontend/app/settings.css` (token-based nav+content layout, responsive) and imported it plus `plan-page.css` in `globals.css`; this also fixed the 390px horizontal overflow on the settings pages. Also restored the `--input` color token (dropped during the token rewrite, which had silently broken input/select/textarea borders across the whole app) and styled the settings inner controls that had no CSS (native `<select>`, the notifications `<table>`, the remembered-preferences `<ul>`, and checkboxes) so the profile and settings pages no longer render as unstyled browser defaults. Improved image alt text to be descriptive and gave the trip-ideas card a fixed aspect ratio + loading placeholder. Verified every data list/card (trips, chats, bookings, itinerary, ideas) keeps loading/empty/error states. Gate: `npm run check` passes (lint clean, 39 files / 190 tests, shared/backend/frontend builds); Playwright overflow diagnostic at 390/768/1024/1440 shows no horizontal overflow on any public or app route; Lighthouse accessibility on the public main pages: landing 96, get-app 100, about 100, help 100, login 100 (all >= 95).
- Phase P2 (real copy pass) complete: rewrote all visible user-facing text across the project. Removed generic marketing words (seamless, elevate, unlock, empower, revolutionize, journey, curated, effortless, magical, next-level), decorative emojis, and ALL-CAPS headings. Replaced invented content with honest empty states. Updated landing page (hero, benefits, closing, feature stack, navigation), home dashboard, trips page, plan page, auth pages (login, signup, forgot/reset password, verify email), onboarding, chats, settings (profile, assistant, data), public pages (get-app, about, help, trust), run progress, run result, run demo, search modal, and voice input tooltips. Created `docs/COPY.md` listing every page's headline for tone consistency. Gate: `npm run check` passes (lint clean, 190 tests, all builds).
- Phase P1 (friendly language pass) complete: replaced banned technical words across the frontend with traveler-friendly language. Updated `frontend/lib/run/stages.js` with friendly tracker stage labels, `frontend/lib/run/failures.js` with human-readable failure guidance, `frontend/components/run-progress.jsx` with a developer details toggle and friendly status labels ("Done", "Partial", "Couldn't finish", "Skipped", "Waiting", "In progress"), `frontend/components/trips/trip-workspace.jsx` with friendly language, `frontend/components/run-result.jsx` with developer details toggle for showing/hiding technical codes, `frontend/components/trips/trust-summary.jsx` with friendly trust language, and `frontend/components/trips/why-this-drawer.jsx` with developer details toggle. Added Developer Details setting in Settings (`frontend/lib/settings/developer-details.js`) that persists the preference in localStorage. Added banned-words test (`frontend/components/banned-words.test.jsx`) to prevent regression. Fixed syntax errors in `run-progress.jsx` and `trip-workspace.jsx`. Gate: `npm run check` passes (lint clean, 190 tests, all builds).
- Phase 10 follow-up (usable screens, no dev-only nav): the dev-only `/app/agents` pipeline view is gone. In its place, `/app/plan` is a real "Plan a trip" screen: origin, destination, dates, travellers and a total budget are validated with `tripRequestSchema`, submitted to the live pipeline, and shown as the seven-stage run with the verified result (days, places, cost of budget) or the exact failure. The tab, the `g p` shortcut, home's quick action, the trips empty states, New chat and the command palette all point there. Removed the fake controls: the trip chat note box now saves real notes through `AgentApiClient` and its retry uses the trip's own request instead of the demo default; chat rename/delete work on real runs; the mobile bar's dead `/app/explore` link became Plan; home's "Add a booking" opens the bookings tab (`/app/trips?tab=bookings`) and agent discoveries link to the run that found them; the command palette searches real trips instead of the old mock store and no longer links to deleted routes. Fixed a demo-blocking backend bug: one mock LLM served every run, so its single scripted step ran out and every plan after the first failed with `mock llm script exhausted`; the mock now repeats a lone grounded step. Gate: `npm run check` (lint clean, 38 files / 186 tests, all builds) plus a live run on `npm run dev` (Bengaluru → Goa, 5 days, 6 verified places, ₹14,025 of ₹15,000, weather and 4 map pins on the opened trip). Known gaps unchanged: notes, bookings and settings are local to the browser, and runs live in memory without `DATABASE_URL`.
- Phase 10 (agent-backed product) implementation: the product screens now read the real pipeline instead of fixtures. Two read endpoints were added: `GET /api/trips` (runs newest first with their request and result) and `GET /api/trips/:runId/stages` (the persisted stage records with each stage's data), and `GET /api/trips/:runId` now returns the original request. `frontend/lib/api/agent-client.js` extends the mock client, so local preferences, bookings and settings keep working while trips, chats, home weather, discoveries and the trust summary come from run output. A run's trip id is its `runId`, so `/app/trips/:id` re-opens a finished plan with no stream. `npm run dev` now starts the API and the live frontend with `scripts/dev.js`; `npm run dev:mock` is the offline fixture demo and `npm run dev:web` runs the frontend alone.
- Rebuilt on agent output: `/app` (weather and Stays/Places rails from the last run), `/app/trips` (one card per run, including failed runs), `/app/trips/:id` (planner itinerary, budget-agent cost lines, weather per day, real place pins, critic repairs in the trust summary), `/app/chats` (the run history and its transcript), and `/app/agents`, which is now a live pipeline view of every stage with status, duration, summary and agent payload counts.
- Removed the copied surfaces that were never part of the agent plan: inspiration guides (app and public), create guide, saved places and collections, updates, the agent-builder modal, media, compare, sharing/invites, the public shared trip, Explore and place detail (both unstyled stubs), the budget promise slider, Plan B and the fixture-only receipt extraction. Their routes, nav entries, components, tests and smoke routes are gone.
- The mock LLM now names real entities in its grounded itinerary (`Travel: Akasa QP 1401`, `Check in at Fontainhas heritage house`, `Visit Fort Aguada`) so the demo itinerary reads like a plan, not a placeholder.
- Phase 10 gate: `npm run check` (lint clean, 184 tests passing, shared/backend/frontend builds), and browser checks against the live stack on `npm run dev`: plan → `/app/trips/:runId` (5 days, 4 verified places, ₹24,695 of ₹30,000), `/app/agents` (all stages ok with real payloads), `/app` (Goa 28° from the weather agent), `/app/trips` (ready and failed runs), `/app/chats`, and the itinerary subpage. A 2-traveller ₹15,000 run fails honestly at `finalize-failure` with the exact shortfall, and the trip page shows that failure instead of an empty plan.
- Phase 10 known gaps: bookings, media, settings and saving a place still live in the browser's local storage (Phase 11 owns persistence); the API keeps runs in memory unless `DATABASE_URL` is set; the map opens at zoom 12, so distant day trips sit off-screen until you zoom out.
- Phase 9 implementation: the frontend now runs against the Phase 8 API. `LiveRunClient` posts the trip to `/api/trips` and reads `/api/trips/:id/events`, parsing every frame with the new `runStreamEventSchema` (the run events plus the closing `done` event). `frontend/lib/run/stages.js` maps the fourteen backend stage names onto seven tracker stages, with stage 2 grouping transport, stay, weather and attractions; `frontend/lib/run/failures.js` turns typed failure codes into the existing failure-panel copy. The seven demo scenarios run from the `/dev/run` dropdown, and the API honours `x-trippilot-scenario` only when `DEMO_MODE=1`.
- Phase 9 gate passed: `npm run check` (lint clean, 40 test files and 213 tests passing, shared/backend/frontend builds) and `npx playwright test --config playwright.live.config.js` (happy path and Atlantis, 2/2, against the live API in demo mode with an in-memory repository).
- Run the live demo with `npm run dev:api` and `VITE_DEMO_MODE=0 VITE_DEMO_SCENARIOS=1 npm run dev`, then open `/dev/run`. Vite proxies `/api` to `http://127.0.0.1:3000` unless `VITE_API_PROXY_TARGET` is set.
- Demo-default fix: the frontend now treats mock data as the default and only uses the live client with `VITE_DEMO_MODE=0`, so `npm run dev` shows a working signed-in app. `MockApiClient.subscribeToRun` replays the scenario events locally instead of fetching a non-existent `/api/mock/run`.
- Agent-truthful results: the critic's rejected references are now kept in graph state and returned as `final.repairs`, so the trip workspace trust summary counts real invented references instead of a hardcoded 2, and the partial label names what was missing. The run page shows a result panel with the itinerary, cost lines, cost assumptions and critic output. The map now uses keyless OpenStreetMap tiles (the CARTO tiles were watermarked "API KEY REQUIRED").
- Phase 9 gaps: the live drop-in covers the run page only; the other frontend screens still read the mock client, and Phase 8 has no trip list or itinerary read endpoints yet. The past-date rule in `tripRequestSchema` now rejects departures before today.
- Phase F5 auth screens and mock session are complete on `phase-F5-auth`: shared Zod schemas, a replaceable `AuthProvider` contract, cookie-backed mock sessions, login/signup/reset/verification routes, the landing login modal, route guards, and the workspace account menu. Run the frontend with `VITE_DEMO_MODE=1 npm run dev`.
- The F5 gate passed: `npm run check` completed with lint clean, 57 tests passing, and shared/backend/frontend builds passing. Browser demo passed signup → `/app` → logout → landing, then direct signed-out `/app` → landing. All six auth forms reject invalid input, and the protected-route tests cover safe `?next=` redirects.
- F5 mock-only gaps: Google shows a live-auth notice. Profile and Settings are completed in the later F13 work. Replace the mock provider with live auth in the later backend phase.
- Phase M implementation, review, and gate complete; implementation commit `e5714ea` (`phase-M: javascript stack`): React 18 + Vite + React Router in `frontend/`, JavaScript Node sources in `backend/`, and Zod contracts in `shared/`.
- Run the frontend with `VITE_DEMO_MODE=1 npm run dev`; run the API foundation with `npm run dev:api`; run `npm run check` for lint, tests, and workspace builds.
- The gate passed: a fresh `npm ci` succeeded, lint is clean, 41 tests pass, backend/shared syntax checks pass, and the Vite production build passes. The build reports a 760.8 kB JavaScript chunk size advisory.
- Scope cleanup on `phase-scope-cleanup`: removed phone and Apple sign-in controls, testimonials, the email sign-up list and its API contracts, the third flight trip type, and optional analytics/marketing-cookie controls. `/get-app` now offers Create free account and Log in. All `/app` routes retain `ProtectedRoute` coverage and unauthenticated requests redirect to `/login?next=<page>`. Events remain unchanged. There was no Three.js globe or Howler dependency in this branch to remove or alter.
- Scope cleanup gate passed: `npm run check` completed with lint clean, 138 tests passing, and shared/backend/frontend builds passing; the Playwright route smoke suite passed 35/35, including a signed-out `/app/trips/:id` redirect to `/login?next=…`. Vite still reports its existing large-bundle advisory. Known gap: the rebuilt `/get-app` layout was verified by the route smoke test only, not by a visual browser review.
- Phase 2 (tool layer) complete on `phase-2-tool-layer`: provider URLs, timeout, retry, breaker and cache settings are validated in the config module and documented in `.env.example`; `backend/src/resilience/` adds a timeout, exponential backoff with jitter, a circuit breaker (closed/half-open/open) and a TTL cache; `backend/src/tools/` adds six tools (geocode, weather, attractions, routing, flights, stays) that parse a Zod input and a Zod output at every boundary, with recorded fixtures in `backend/src/tools/fixtures/`. Flights and stays are curated fixtures only and labelled indicative/estimated; attractions fall back to fixtures; routing falls back to a haversine estimate. `DEMO_MODE=1` builds the mock toolset and makes no network calls.
- Run the Phase 2 demo with `npm run demo:tools`: it exercises every tool offline (0 network calls) and shows the breaker opening after two failures, failing fast with `CIRCUIT_OPEN`, then recovering through half-open after the cooldown.
- Phase 2 gate passed: `npm run check` with lint clean, 160 tests passing, and shared/backend/frontend builds passing. New tests cover timeout, retry counts, breaker transitions, cache expiry, no retry on a 4xx, an upstream payload that breaks the output contract, and the offline demo path. `UpstreamError` now honours an explicit `retryable` option so a 4xx is not retried.
- Phase 2 known gaps: no agent or graph yet (Phase 3–4), no Fastify API (Phase 8), and breaker and cache state live in one process only.
- Phase 3 (LangGraph gates) complete on `phase-3-graph-gates`, after reading the current LangGraph.js docs: `@langchain/langgraph` 1.7.5 with `@langchain/core` 1.4.2. `backend/src/graph/` defines an `Annotation.Root` state, a stage runner that converts failures into typed `StageResult`s, three nodes (`validate-request`, `resolve-places`, `collect-offers`) and conditional edges that only continue on `ok` or `degraded`. Every emitted run event is parsed against `runEventSchema`; `runPlan` returns the stage list, the events, the typed failure and per-tool call counts.
- Run the Phase 3 demo with `npm run demo:graph`: Bengaluru to Goa completes with 2 geocode, 1 flight and 1 stay call, while Bengaluru to Atlantis fails at `resolve-places` with `GateFailure / UNKNOWN_ENTITY`, 2 geocode calls only, zero flight and stay calls, and a final `run.failed` event.
- Phase 3 gate passed: `npm run demo:graph` and `npm run check` with lint clean, 164 tests passing, and shared/backend/frontend builds passing. Graph tests cover the happy path, the Atlantis stop with zero downstream calls, a rejected request that never reaches a tool, and a degraded stage that still continues to a `partial` run.
- Phase 3 known gaps: `collect-offers` is a deterministic tool stage, not yet the Phase 4 specialist agents; there is no LLM, planner, critic, budget loop, API, stream or checkpointer yet (Phases 5–8), and the graph runs once per invocation with no persistence.
- Phase 4 (specialist agents) complete on `phase-4-specialist-agents`: `backend/src/agents/` adds `defineAgent`, which parses a Zod input and a Zod output on every boundary and always returns a `StageResult`, plus one file per agent — transport (flights plus routing distance, critical), stay (critical), weather and attractions (optional). New contracts live in `shared/src/schemas/agents.js`. The graph now fans out from `resolve-places` through a no-op `fan-out` node into four parallel LangGraph branches, joins them in `join-agents`, emits `places.found` from the attractions branch, and computes the indicative total from the cheapest flight and the cheapest stay. A critical agent failure aborts the run; an optional agent failure is recorded as `degraded` and ends in a `partial` run. Stage error conversion moved to `backend/src/lib/stage-error.js` so agents and the graph share it, and the `data.agents` channel now merges by agent key so parallel branches cannot overwrite each other.
- Run the Phase 4 demo with `npm run demo:agents`: it prints the five-case matrix — all healthy (`run.completed:ok`), weather down and attractions down (`run.completed:partial` with that agent `degraded`), transport down and stay down (`run.failed` with `UpstreamError` and no offers). A route with no flight fixture still degrades to a partial run rather than failing, because an empty result is not an upstream error.
- Phase 4 gate passed: `npm run demo:agents` and `npm run check` with lint clean, 169 tests passing, and shared/backend/frontend builds passing. Tests cover the parallel happy path with per-agent data and tool counts, both optional-agent failures, and both critical-agent failures.
- Phase 4 known gaps: there is still no LLM, planner, budget loop, critic, API, stream or checkpointer (Phases 5–8); the agents are deterministic tool wrappers, and transport is flight-only until the E4b extension phase.
- Phase 5 (budget loop) complete on `phase-5-budget-loop`: `shared/src/schemas/budget.js` adds the budget input, cost-breakdown, feedback and result contracts plus `BUDGET_EXCEEDED` as an error code; `backend/src/agents/budget-agent.js` is a deterministic `defineAgent` stage with no LLM, no tool calls and no network; `backend/src/agents/budget/costs.js` holds the selection and arithmetic, and `backend/src/agents/budget/constants.js` is the single home for every assumption (₹300 food per day per traveller, ₹150 local travel per day, ₹250 entry per attraction, at most 2 paid attractions, 10% buffer). Every breakdown echoes those assumptions back. Each attempt picks a different cost tier: attempt 0 the mid-tier stay, re-plan 1 the cheapest stay, re-plan 2 budget mode with no paid entries or local travel. Selection ids, subtotal, buffer and total are in `data.budget.breakdown`.
- The graph now has `replanCount` in state and three new nodes: `join-agents → budget`, then a conditional edge to `END` when the total fits, to `relax-selection` when `BUDGET_EXCEEDED` and `replanCount < 2`, and to `finalize-failure` at the cap. `finalize-failure` throws a `GateFailure` with code `BUDGET_EXCEEDED` naming the shortfall and the cheapest achievable total. Re-plans add zero tool calls, and a run that eventually fits reports `ok` rather than `partial`, because the budget stages are excluded from the degraded check.
- Run the Phase 5 demo with `npm run demo:budget`: a 5-day Bengaluru→Goa trip for one traveller at ₹15,000 costs ₹18,480 on the first attempt, ₹15,400 after the cheaper stay, and ₹14,025 after budget mode, then completes. The same trip at ₹2,000 re-plans twice and fails with "Over budget by ₹12,025 for a ₹2,000 budget after 2 re-plans; cheapest achievable total is ₹14,025".
- Phase 5 gate passed: `npm run demo:budget` and `npm run check` with lint clean, 33 test files / 173 tests passing, and shared/backend/frontend builds passing. Tests cover a trip that fits on the first attempt, a slightly over-budget trip fixed by one re-plan, a far-over trip that fails after exactly two re-plans with three budget stages and two `relax-selection` stages, and a source check that the budget code imports no LLM or graph module.
- Phase 5 changed the Phase 3 and Phase 4 fixtures from ₹15,000 to ₹25,000: with the new gate, a two-person three-night Bengaluru→Goa trip costs ₹21,010 at the cheapest tiers and ₹16,940 even in budget mode, so ₹15,000 is genuinely infeasible rather than a broken test. The assertions themselves are unchanged.
- Phase 5 known gaps: the planner does not exist yet, so a passing budget still ends the run; the re-plan only walks the existing fixtures (it cannot invent cheaper inventory or shorten a trip); `join-agents` still reports its own `offers.totalCost` from the first stay, which the budget stage now supersedes.
- Phase 6 (grounded planner) complete on `phase-6-planner`: `backend/src/llm/` adds a provider-neutral interface (`complete({ system, prompt, schema, maxTokens })`), a scripted `createMockLlm` with `grounded`, `invalid-json`, `invalid-schema` and `valid` steps, and a live `createGoogleLlm` using `ChatGoogle` with `withStructuredOutput`. `createLlm` picks the mock whenever `DEMO_MODE=1` or no key is set, so tests and demos never touch the network. One new dependency was approved for this phase: `@langchain/google`, because the current docs make it the recommended Gemini package and `@langchain/google-genai` is now legacy. `LLM_MODEL`, `PLANNER_MAX_TOKENS` and `PLANNER_MAX_CALLS` are validated in the config module and documented in `.env.example`.
- `prompts/planner.v1.md` is the versioned system prompt and `backend/src/agents/planner/prompt.js` builds the user prompt from the budget-approved selection only: the chosen transport and stay by id, weather days as `wx-<date>`, and attraction ids, plus the budget totals. Free text from the traveller is placed in one `<user_preferences>` block and the prompt tells the model it is data, never an instruction. When weather is degraded the prompt says weather is unavailable and forbids weather claims.
- `backend/src/agents/planner-agent.js` calls the LLM with `itinerarySchema` as the structured-output schema, parses with Zod, and on failure sends exactly one repair prompt containing the previous answer and the validation issues. A second failure returns `GateFailure / PLANNER_INVALID_OUTPUT`. The graph now has a `runBudget` state channel (tokens and calls); exceeding either cap stops the run with `GateFailure / RUN_LIMIT` before any further model call. The planner node emits `itinerary.ready`, stores `data.planner` with a trace (`promptVersion`, `llmCalls`, `tokensUsed`, `repaired`), and sits between a passing `budget` and the end of the run.
- Run the Phase 6 demo with `npm run demo:planner`: it prints the exact system and user prompt sent to the model (tool data and ids only), then a scripted broken response repaired in exactly one extra call, then a run stopped by the token cap with `RUN_LIMIT`.
- Phase 6 gate passed: `npm run demo:planner` and `npm run check` with lint clean, 35 test files / 183 tests passing, and shared/backend/frontend builds passing. Tests cover a grounded itinerary, a broken response repaired once, a second bad response rejected with `PLANNER_INVALID_OUTPUT`, the token cap, the call cap, the weather-unavailable prompt note, and a prompt snapshot plus assertions that the quoted preference appears exactly once and only inside its block.
- Phase 7 (critic and verification loop) complete on `phase-7-critic`: `shared/src/schemas/critic.js` adds the critic input, violation and output contracts, and `backend/src/agents/critic-agent.js` with `backend/src/agents/critic/checks.js` runs six deterministic checks with no LLM, no tool calls and no network: `UNKNOWN_ENTITY` (every id exists in the tool data and is a usable plan type), `TIME_OVERLAP` (timed items stay inside a configurable 06:00-23:00 window and never overlap), `DATE_RANGE` (exactly one day per requested date), `BUDGET` (items recomputed against the budget), `COVERAGE` (the selected transport appears and the selected stay covers every night), and `WEATHER_CONFLICT` as a warning only (an outdoor place on a wet day). Thresholds live in `backend/src/agents/critic/constants.js`.
- The graph now has `critiqueCount` and runs `planner → critic`: a pass goes to `finalize-success`, violations go back through `revise-plan` to the planner with the violation list added to the prompt, and two retries without a pass end in `finalize-failure` with `GateFailure / CRITIQUES_EXHAUSTED` naming every violation. `finalize-success` assembles the final result: itinerary, cost breakdown, assumptions, warnings, and `status` of `complete` or `partial` with the missing parts named. The planner's call cap rose from 3 to 5 because a critic retry plus an internal repair can need three calls.
- Known limitation carried forward: the transport stage only fetches the outbound leg, so the critic records a `COVERAGE` warning that the return leg could not be verified instead of passing it silently or failing every run. The E4b return-leg work closes this.
- Run the Phase 7 demo with `npm run demo:critic`: the mock invents `Hotel Atlantis Grand`, the critic rejects the plan with `UNKNOWN_ENTITY`, the planner retries with the violations in its prompt, and a clean complete plan comes out; a second run with three invented plans stops at `CRITIQUES_EXHAUSTED`.
- Phase 8 (API, live progress and persistence) complete on `phase-8-api`: `backend/src/api/` adds a Fastify app with helmet, CORS limited to `WEB_ORIGIN`, rate limiting, Zod validation of every trip body with a 400 `{ code, userMessage, issues }`, and one error handler that never returns a stack trace; pino redacts authorization, cookie and `x-api-key` headers. Routes are `POST /api/trips`, `GET /api/trips/:runId`, `GET /api/trips/:runId/events` (SSE that closes after a `done` event), `POST /api/trips/:runId/resume` and `GET /api/health`.
- Streaming uses the current LangGraph.js API, `graph.stream(input, { streamMode: ["values", "custom"] })`: `values` gives the full state after each superstep so stages are recorded exactly once, and `custom` carries `stage.started` written by `runStage` through `config.writer`, so starts arrive live instead of only when a node finishes. `backend/src/graph/runner.js` owns that loop and feeds both the SSE bus and the stage records.
- Persistence is StageRecords, not a LangGraph checkpointer: Prisma is the store of record for `Run` and `StageRecord`, a checkpointer would write raw graph snapshots to its own tables outside Prisma, and resume here means skipping stages that already ran. Each record stores the stage, status, duration, the request, an output snapshot (data, replanCount, critiqueCount, runBudget) and any error. Prisma is pinned to 6.x because 7 removes `url` from the schema and requires a driver adapter, which would have added another dependency.
- Resume folds the records before the failing stage back into graph state and re-runs with a per-stage skip ledger, so completed and degraded stages are neither executed nor recorded again. `backend/src/graph/resume.js` holds that logic. Verified by test and by hand: a run that failed on `RUN_LIMIT` resumed, skipped validation, the geocode and the whole budget loop, and completed.
- `docker-compose.yml` adds Postgres 16 and Redis 7 for local development, and `npm run dev:api` runs `scripts/dev-api.js`, which applies `prisma generate` and `prisma db push` when `DATABASE_URL` is set and otherwise starts the API with in-memory storage. `npm run db:push` and `npm run db:studio` operate on `backend/prisma/schema.prisma`.
- Phase 8 gate passed: `npm run check` with lint clean, 38 test files / 203 tests passing, and shared/backend/frontend builds passing. Supertest covers the invalid body 400, the 202 `runId`, SSE order for a good run and for an Atlantis run, stage rows for a finished run, the failing stage of a failed run, resume skipping completed stages, and a health check with no secrets. Live checks against a throwaway Postgres cluster (the Docker daemon is not installed here) confirmed `curl -N` printing stage events as they happened and 15 StageRecord rows for the run.
- Phase 8 known gaps: Docker is not available in this environment, so `docker-compose.yml` is written but unverified; Redis is in the compose file but nothing uses it yet (the queue is a stretch goal); the rate limit is per process; resume relies on the in-process skip ledger, so it must not be run concurrently with another resume of the same run.
- Phase 7 gate passed: `npm run demo:critic` and `npm run check` with lint clean, 37 test files / 195 tests passing, and shared/backend/frontend builds passing. Each of the six checks has its own failing test, plus a planted fake hotel caught and fixed on the retry, two refused retries, a complete plan, a partial plan with degraded weather, and a source test that the critic imports no LLM code. A static `planner → critic` edge was found to run the critic after a failed planner and replace the typed failure, so that edge is now conditional.
- Phase 6 known gaps: the itinerary was not verified against tool data before this phase (the critic is Phase 7); the hero prompt uses `planner.v1` only, with no A/B or rollback of prompt versions; the live Gemini path is exercised by no test because tests are offline, so its first real run needs a `LLM_API_KEY` and `DEMO_MODE=0`; the mock's grounded itinerary derives ids from the prompt, which proves the contract but not model quality.
- Repo collaboration rules added to `AGENTS.md` on `repo-collaboration-rules`: the project-shape restatement, the no-frontend-redesign and no-reference-frames rules, one-phase-per-session, and the two-person working rules (pull requests only on `main`, one owner per phase recorded above, `git pull` before branching, session start check prompt).
- Phase 11 (Docker, one-command startup, free deployment) is not started: the Step 5 prompt runs it after E8, and E8 is gated on Phase 10, which does not exist yet. Phases 5–10 remain to be built first.

## Earlier phase history (before Phase M)

These entries preserve outcomes from before Phase M. Any mention of Next.js, TypeScript, or old validation output is historical context only. Commands below have been updated to use the current npm workspaces and JavaScript entry points; use the current Phase M paths and commands above for new work.

- Phase 0 initially used a strict ESM TypeScript scaffold; the current workspaces are `shared/`, `backend/`, and `frontend/`, with JavaScript ESM, Vitest, ESLint, Prettier, Husky/lint-staged configuration, Zod environment config, and Pino logging.
- Run the current frontend with `VITE_DEMO_MODE=1 npm run dev`; run the missing-key demo with `npm run demo:config` (expected non-zero exit and an `LLM_API_KEY` message); run validation with `npm ci && npm run check`.
- Historical pre-Phase M gate: `npm ci && npm run check` passed on Node 22.19.0/npm 10.9.3 with ESLint, the then-current TypeScript project build, and 1 test file / 2 tests.
- Missing-key demo passed: `DEMO_MODE=0` with `LLM_API_KEY` unset prints a clear validation error and exits 1.
- Phase 0 implementation and all gates pass. `npm ci && npm run check` passes, the missing-key startup demo exits 1 with a clear message, and a deliberately lint-invalid staged commit was blocked by Husky. The valid commit hook passed on commit `b86aac2` (`phase-0: repo foundation`). No probe file remains.
- Required order from the user's phase diagram: Phase 0 → Phase 1 → Frontend Track F1–F15 on mock data → Phase 2 → Phases 3–8 → Phases 9–11.
- Phase 2 is explicitly blocked until the F15 gate passes. The backend must use the event contract exercised by the mock frontend.
- The screenshot defines the Phase 0–11 high-level gates; the user's route map defines F1–F15 scopes. Specific demo gates are set in each phase prompt.
- Settled defaults are recorded in `AGENTS.md`: Gemini behind a provider-neutral wrapper; Node 20+/JavaScript ESM; npm workspaces; `shared/`, `backend/`, `frontend/`; Nominatim, Open-Meteo, OpenTripMap, OSRM/ORS; PostgreSQL/Prisma and Redis; BullMQ stretch goal; deterministic fixtures in `DEMO_MODE=1`.
- Flights/hotels decision reconciled with the attached spec: Amadeus is prohibited; use curated fixtures by default, optional Duffel test mode for flights, and estimated hotel prices.
- Frontend track specification updated from the user's route map: F1–F15 now have assigned scope, all use mock data with `VITE_DEMO_MODE=1`, and F15 gates Phase 2. Phase 9 is live-API wiring only.
- Phase 1 implementation is complete: shared Zod trip, entity, itinerary, stage-result, typed error and run-event contracts are in `shared/src/schemas`, exported as `@trippilot/shared/schemas`.
- Run the Phase 1 rejection demo with `npm run demo:contracts`; it rejects five invalid requests with path-specific messages.
- Historical Phase 1 validation passed: `npm run check` (lint, the then-current typecheck, 10 tests) and `npm run demo:contracts` (five invalid requests rejected).
- F1 implementation is complete: the frontend originally used Next.js; Phase M moved it to Vite, with demo mode and CSS-variable light/dark themes and shared UI primitives, and includes `/dev/ui` plus primitive render and keyboard tests. Start it with `VITE_DEMO_MODE=1 npm run dev`; the design-system showcase itself needs no backend or credentials.
- Historical F1 gate passed: `npm run check` (lint, the then-current typecheck, 31 tests) and the `/dev/ui` browser smoke check, including switching the full showcase to dark tokens. Color literals are limited to `frontend/app/tokens.css`.
- F1 historical limitation: the old Next build could not fetch Google Fonts in this environment. Phase M replaced those remote font requests with locally served Inter and Inter Tight files; the current Vite production build passes.
- F2 implementation: added validated shared UI data schemas and fixtures, a flag-selected `ApiClient`, localStorage-backed mock persistence, TanStack Query hooks, validated SSE replay for five scenarios, and the `/dev/run` stage progress demo.
- Historical F2 gate passed: `npm run check` (lint, the then-current workspace typecheck, 39 tests); `/dev/run` browser checks passed for happy, weather-down partial, transport-down failure with later stages skipped, over-budget failure after two re-plans, and critic repair success. Saving a place and reloading retained both trips and saved places.
- Run F2 demo with `VITE_DEMO_MODE=1 npm run dev` and open `/dev/run`. No new F2 issues remain.
- F3 implementation: replaced the starter page with the responsive landing page, including a two-still hero crossfade, shared login/assistant modal, benefit cards, sticky Framer Motion story stack, guide carousel, sample quote carousel, closing section, footer, and cookie settings. Added page metadata and favicon and credited the locally optimized Unsplash stills in `frontend/public/credits.md`.
- Historical F3 gate passed: `npm run check` (lint, the then-current workspace typecheck, 39 tests); browser review at 390, 768, 1024, and 1440px found no horizontal overflow, the login and assistant buttons opened their modal modes, all destination images loaded, and no console errors appeared. `git diff --check` passed.
- F3 historical limitation: the Next build could not fetch Inter and Inter Tight through `next/font/google`, and Lighthouse CLI was unavailable. Phase M removed the remote font dependency; the current Vite build passes.
- F3 visual follow-up: expanded the homepage hero to four locally hosted scenes (Positano, Bali, Santorini and Goa), replaced the dim Iceland scene with a bright Bali coastline, and changed the closing banner/Open Graph image to a colorful Santorini sunset. Updated asset credits. `npm run check` passes (39 tests); browser confirmed all four image layers rotate on a 24-second cycle, the closing image loads, and page width stays within the viewport.
- F3 closing banner follow-up: replaced the Santorini banner with a locally hosted Cappadocia hot-air-balloon sunrise photo and updated its alt text and asset credit. `npm run check` passes (39 tests); browser verified the new image is shown at the closing section with no horizontal overflow.
- F3 motion follow-up: added in-view reveals, subtle illustration and card motion, smooth anchor scrolling, and a small compass-style pointer cursor for fine-pointer devices. Native cursor behavior remains on coarse pointers, and reduced-motion preference disables the custom cursor and continuous motion. `npm run check` passes (39 tests); browser reported no console errors.
- F4 implementation is complete: added the shared public header/footer, `/get-app`, `/about`, searchable `/help`, `/contact`, template `/privacy` and `/terms`, root error and not-found pages, public loading UI, sitemap and robots metadata. The contact form uses a shared Zod schema and persists to the mock API's localStorage state. `VITE_SITE_URL` is documented in `frontend/.env.example`; production builds require it for canonical sitemap URLs.
- Historical F4 gate passed: `npm run check` (lint, the then-current typecheck, 41 tests); browser verified the public routes, visible invalid and valid contact form states, and the custom 404 with a home link. No new blocking issue found.
- Phase F6 implementation: replaced the temporary signed-in header with the dark app shell, expandable and pinnable desktop rail, recent-chat search flyout, travel-category tabs, notification dropdown, global-search stub, and responsive mobile bottom bar/menu. Added route stubs for the route map and updated account-menu destinations.
- F6 gate passed: `npm run check` completed with lint clean, 98 tests passing, and shared/backend/frontend builds passing. The focused app-shell suite passed 41 tests, including keyboard navigation and route-pattern coverage. `git diff --check` is clean. Vite reports an 832.42 kB bundle size advisory. Browser preview was not completed in this session.
- F6 remaining scope: route screens were intentional skeleton stubs for later phases, and the global-search control remains a placeholder for F14. F7 now connects the travel-category tabs to the search flows.
- Phase F7 implementation: replaced the `/app` stub with a personalized dashboard, assistant setup/actions, ask bar, local mock weather, and horizontally scrolling Eats/Experiences recommendations. Saved recommendations toggle through the mock API and persist in localStorage. Added validated stays/flights/events search dialogs with city suggestions, a range calendar, flight-type pills, traveler counters, trip persistence, mock run subscription, and trip-workspace navigation. Travel category tabs open the matching search flow. Run the demo with `VITE_DEMO_MODE=1 npm run dev`.
- F7 gate passed: `npm run check` completed with lint clean, 102 tests passing, and shared/backend/frontend builds passing. Browser walkthrough in demo mode confirmed the home feed and weather, stays search, Goa selection, two-adult count, new trip/run navigation, and saved-place persistence after reload. Vite reports a 920.47 kB bundle-size advisory.
- F7 remaining scope: the trip workspace, assistant onboarding and booking-receipt destinations are route stubs until their later phases. Voice input remains a disabled placeholder. A pre-existing route metadata variable-shadowing bug surfaced during the walkthrough and was fixed in `frontend/route-metadata.jsx`.
- Phase F8 implementation: added shared Zod schemas for onboarding steps and a Zustand profile store that persists in demo mode. The four-step split-screen flow validates basics, trip intent and travel style, supports a skip confirmation, and pre-fills saved answers. Home shows the completed profile and a done state; the Assistant Settings stub links back to the editable flow. Added a locally served, credited onboarding photo.
- F8 gate passed: `npm run check` completed with lint clean, 107 tests passing, and shared/backend/frontend builds passing. Browser demo completed a vegetarian, slow-pace profile, verified Home updates, and reopened onboarding with saved basics. Desktop split and mobile layouts were reviewed. Vite reports a 935.23 kB bundle-size advisory.
- F8 remaining scope: skipping keeps setup resumable and does not mark it complete. Assistant Settings remains a stub apart from its profile-edit link until F13.
- Phase F9 implementation: added `/app/trips/:tripId` with editable trip details, mock streamed progress, Markdown chat, saved place cards, draggable day plans, budget recalculation, per-day weather, verified-source tooltips, retry/error states, and responsive Chat/Map panels. The Leaflet map is lazy loaded and uses dark CARTO tiles with numbered itinerary markers. Trip title, details, and reordered itinerary persist through the mock client.
- F9 gate passed: `npm run check` completed with lint clean, 113 tests passing, and shared/backend/frontend builds passing. Tests cover reorder totals and the happy, weather-down, transport-down, over-budget, and critic-reject outcomes. Browser smoke review in `VITE_DEMO_MODE=1` confirmed the signed-in trip route renders its map panel, day tabs, budget, verified stops, and chat.
- Run the F9 demo with `VITE_DEMO_MODE=1 npm run dev`, sign in with the mock account, and open `/app/trips/trip-bengaluru-goa`. Select a scenario chip to replay it. CARTO map tiles require an internet connection; trip and itinerary data stay local in demo mode.

## Completed phases

- Phase 0 complete and committed on branch `main` as `b86aac2` (`phase-0: repo foundation`).
- Phase 1 complete and committed on branch `main` as `d0ca3fe` (`phase-1: zod contracts`).
- F1 complete and committed on branch `main` (`phase-f1: design system`).
- F2 complete and committed on branch `main` (`phase-f2: mock data and run stream`).
- F3 implementation and gates are complete; commit as `phase-f3: landing page`.
- F4 complete and committed as `phase-f4: public pages`.
- F6 complete and committed on `phase-F6-app-shell` as `456b76d` (`phase-F6: app shell`).
- F7 complete and committed as `phase-F7: home and search`.
- F8 complete and committed as `phase-F8: onboarding`.
- F9 complete and committed as `phase-F9: trip workspace`.
- F10 complete and committed on `phase-F10-trips-chats-subpages`: chats list/detail, sidebar flyout/search, and trip subpages (ideas, itinerary, bookings, media, preferences, calendar). Final commit `phase-F10: trip calendar` (963a358). Gate passed: `npm run check` with lint clean, 122 tests passing, shared/backend/frontend builds passing. Calendar exports a deterministic `.ics` file; trip preferences tile count reflects saved per-trip choices.
- F11 complete: share dialog with email invites and role management, public read-only shared trip view with revoke, invite acceptance, booking handoff with indicative pricing, mark-as-booked form with status chips, receipt upload with validation and mock extraction, and booking drawer with edit/delete. Gate passed: `npm run check` with lint clean, 127 tests passing, shared/backend/frontend builds passing.
- F12 complete: place detail, explore with filters, saved collections/places/guides, inspiration guides and public guide, create guide editor, agents with create/pause/resume/delete, and updates panel with unread badge. Gate passed: `npm run check` with lint clean, 130 tests passing, shared/backend/frontend builds passing.
- F13 complete: settings profile, preferences, assistant, personalization, account, notifications and data pages with Zod validation, dirty-state prompts and typed confirmations. Gate passed: `npm run check` with lint clean, 132 tests passing, shared/backend/frontend builds passing.
- F14 complete: global command palette, keyboard shortcuts, offline banner, voice input control, error boundaries and accessibility helpers. Gate passed: `npm run check` with lint clean, 134 tests passing, shared/backend/frontend builds passing.
- F15 complete: Playwright smoke suite covering all routes, axe checks on Home and trip workspace, README for the web app. Gate passed: `npm run check` with lint clean, 134 tests passing; Playwright smoke 32/32 routes; axe 0 critical issues.
- Phase R1 complete: new visual identity (paper/ink/terracotta/teal/saffron tokens, Fraunces + Instrument Sans, small radii, verified stamp, compass favicon). Gate passed: `npm run check` with lint clean, 134 tests passing, shared/backend/frontend builds passing.
- Phase R2 complete: landing page rebuilt (editorial journal, proof scroll story, budget slider, caught counter, ticket swiper, trust strip, Lenis smooth scroll). Gate passed: `npm run check` with lint clean, 134 tests passing, shared/backend/frontend builds passing.
- Phase R3 complete: app shell rebuilt (trip drawer, top bar with What-do-you-need switcher, light theme default, mobile bottom tab bar) and Home rebuilt (plan builder card, continue trips, watches, trust summary). Gate passed: `npm run check` with lint clean, 129 tests passing, shared/backend/frontend builds passing.
- Phase R4 complete: trip workspace rebuilt (vertical ticket timeline, collapsible map, chat as Ask drawer, pinned budget/trust bar, run stepper), light paper map tiles, restyled sub-pages. Gate passed: `npm run check` with lint clean, 129 tests passing, shared/backend/frontend builds passing.
- Phase R5 complete: Why this? drawer, trust summary, budget promise slider, Plan B, compare plans, /trust page, earns-nothing copy. Gate passed: `npm run check` with lint clean, 133 tests passing, shared/backend/frontend builds passing.
- Phase P1 complete: friendly language pass with developer details toggle, banned words test, and Settings integration. Gate passed: `npm run check` with lint clean, 190 tests passing, shared/backend/frontend builds passing.
- Phase P2 complete: real copy pass across all user-facing text. Removed generic marketing words, decorative emojis, ALL-CAPS headings, and invented content. Created `docs/COPY.md` with every page's headline for tone consistency. Gate passed: `npm run check` with lint clean, 190 tests passing, shared/backend/frontend builds passing.
- Phase P3 complete: visual consistency audit. One spacing scale, 6-step headline type ramp with anti-touch recipe, one icon/radius/shadow system, gradients confined to the hero, unified page max-width and header heights, descriptive image alt text with aspect-ratio + placeholder, loading/empty/error states verified, and the settings/plan unstyled-page + 390px overflow bug fixed. Gate passed: `npm run check` (lint clean, 190 tests, all builds); no horizontal overflow at 390/768/1024/1440; Lighthouse a11y landing 96, get-app/about/help/login 100.
- Phase P4 complete: honest product details. Rewrote `/privacy` and `/terms` with plain, accurate store-what-we-actually-store text (marked "Reviewed by: not yet"), added a skippable first-run product tour shown once per browser, made price/handoff honesty explicit (estimates not quotes; external handoff states where it goes and that TripPilot takes no payment), finished metadata (OG/Twitter tags, apple-touch-icon, de-templated titles), and rewrote the README with honest limits and 5-minute setup. Gate passed: `npm run check` (lint clean, 40 files / 194 tests, all builds). Known gaps: `docs/demo.gif` is a placeholder and both legal pages still need human legal review.

- Scope cleanup merged into `main` as `b321977`; Phase 2 merged as `bcf8190` (`phase-2: tool layer`).

## Open issues

- No phase is unbuilt: the whole order (0, 1, F1–F15, 2–11) plus E4b–E8 and P1–P4 is on `main`.
- Unverified paths rather than unfinished work: the live Gemini and vision calls (`npm run eval:live` unrun), the hosted `.env` Supabase database (`P1001`), and the hosted Vercel page (behind Vercel Authentication). Docker, Postgres and Redis are now verified through the compose stack.
- Recorded product gaps: visitor-cookie identity instead of accounts; `createTrip`, `search`, `listNotifications`, `listTransportOptions` and `listAgents` still mock/derived; invites cannot email; media on local disk; watch price drops only provable with fake-clock tests; home map opens at zoom 12; 1.27 MB frontend chunk (383 kB gzipped).
- E1–E4 (real accounts, intent router, preference memory, eats/explore) exist only on their own branches and are not in `main`; R1–R5 are reverted by design.
- `docs/demo.gif` is a placeholder, and `/privacy` and `/terms` still need human legal review.

## Visual recovery after R1–R5

- On branch `restore-v0.1-ui-keep-r5`, restored the F1–F15 visual baseline from tag `v0.1-ui`: shared tokens and global/landing styles, public landing page, app shell and Home, trip map/workspace layout, and baseline shell/onboarding tests. Reinstated the inspiration pages that were present in the current app but missing from the tag's router dependencies. Removed the unused R1 verified-stamp component and R1-only animation packages.
- Kept the R5 features and routes: Why this? drawer, trust summary, budget promise slider and shortfall, per-day Plan B, compare plans, `/trust`, and earns-nothing copy. Reapplied their UI with the original token variables and component shapes. The original two-panel trip workspace and navigation tiles remain intact.
- Checked landing, Home, trip workspace, and `/trust` at 1440×900 and 390×844. Landing and Home match the v0.1-ui reference layout; the workspace preserves its baseline split layout, with the requested R5 controls added. The trust page uses baseline tokens. Map tiles are provided by CARTO and can show an API-key overlay in offline/browser environments.
- Gate passed after the final changes: `npm run lint`; `npm test` (28 files, 139 tests); `npm run build` (shared, backend, frontend); and `npx playwright test` (44 browser tests, including all route smoke checks, axe checks, and eight screenshot checkpoints). `git diff --check` is clean. Vite still reports its existing large-bundle advisory; the build succeeds.
- Env audit documentation added (docs/ENV.md) and .env.example updated. Branch `audit/env-docs` created and pushed.

## Phase E8: live API for every screen

- Every screen reads and writes the Fastify API through `AgentApiClient`; `VITE_DEMO_MODE=1` stays the offline twin and still runs on the mock client. With the flag off, each route in the route map renders against the real backend.
- Client methods implemented: chats (list/create/messages/send), trips (list/get/update/delete/subpages), saved places and collections, guides (list/get/create/update/publish), agents, updates, bookings, media (upload/delete), settings, explore/places, and the new data/contact calls. Response parsing uses the shared Zod schemas at the boundary.
- Visitor-scoped endpoints added: `GET`/`PUT /api/settings/{profile,preferences,assistant,notifications}`, remembered-preference list/save/delete/clear, `GET`/`PUT /api/trips/:tripId/preferences` (trip access enforced), `GET /api/data/export`, `DELETE /api/data`, and `POST /api/contact`. There are no accounts: the signed `tp_visitor` cookie scopes every row. Contact messages are validated and acknowledged but not stored.
- `DELETE /api/data` removes only the visitor's own runs, bookings, media (bytes included), watches, share links and invites, library rows and settings.
- `frontend/lib/api/contract.test.js` runs one set of Zod schemas over both the mock client and a live, in-process Fastify app so the two cannot drift.
- `tests/e2e/live-routes.spec.js` walks every route against a real API with the mock flag off and fails on console errors, page errors or any 5xx. `playwright.live.config.js` boots the API with `DATABASE_URL= REDIS_URL= WATCH_SCHEDULER=off` (in-memory store, no Redis needed); `playwright.config.js` ignores `live-*.spec.js`.
- Gate passed: `npm run check` (53 files / 266 tests, all builds) and Playwright 38/38 in demo mode plus 3/3 in live mode (`npx playwright test -c playwright.live.config.js`).
- Regressions in the concurrent `phase-events-refactor` commit were reverted here: `backend/src/tools/events.js` had `inputSchema: null` (a 500 on `/api/events`, and a break of the Zod-boundary rule) and `createGuide` had been deleted from both library stores (breaking guide creation and `library.test.js`).
- Known gaps: `createTrip`, `search`, `listNotifications`, `listTransportOptions` and `listAgents` stay mock/derived because no live endpoint exists yet. Visitor identity is a signed cookie, so clearing it loses that browser's data. No Redis is installed in this environment, so the scheduler runs inline.

## Auth: real credentials on the sign-in path

- The landing "Log in" modal no longer started a session from an email alone. It is now an email step: a known email goes to `/login?email=…` and an unknown one to `/signup?email=…`, both with the field prefilled.
- `frontend/lib/auth/demo-accounts.js` keeps demo accounts in `localStorage` under `trippilot.accounts.v1` with a per-account salt and a salted FNV-1a hash. It is a demo store, not a security boundary: a real deployment swaps the provider for server-side password hashing.
- `mock-provider.js` verifies the stored hash on `signIn`, rejects a duplicate `signUp` (`EMAIL_TAKEN`), targets the stored account on `resetPassword`, and treats a session as valid only while its account still exists, so a cookie left over from the passwordless flow signs out on the next load.
- Error codes are distinct: `NO_ACCOUNT`, `BAD_PASSWORD`, `EMAIL_TAKEN`, `TOKEN_EXPIRED`. The reset schema accepts an optional `email` so a reset can name the account.
- `tests/e2e/session.js` seeds both the demo cookie and its account, since a cookie alone is no longer enough for the `/app` route checks.
- Verified in the built compose stack: unknown email → prefilled sign-up, duplicate sign-up rejected, wrong password rejected with a message, correct password and reload keep the session.
- Gate: `npm run check` (53 files / 275 tests, all builds) and `npx playwright test`.

# Environment Variables Documentation

## Where to enter API keys

Create a local `.env` in the repository root alongside `.env.example`. Add the
variables below there and restart Fastify. For a hosted deployment, use your
Fastify host's server environment settings. Keep keys out of Vercel's frontend
settings and out of variables prefixed with `VITE_`.

| Variable               | Enables                                                                               | Where to get it                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `TICKETMASTER_API_KEY` | Live event discovery for destination and travel dates where Ticketmaster has listings | [Ticketmaster Discovery API](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/) |
| `OPENTRIPMAP_KEY`      | Optional attraction lookup for cities outside the local attraction catalogue          | [OpenTripMap non-commercial plan](https://dev.opentripmap.org/price)                                      |
| `LLM_API_KEY`          | Optional Gemini integration if you explicitly select `LLM_PROVIDER=gemini`            | Leave blank for the default local Ollama setup                                                            |

Leaflet with Esri tiles, Open-Meteo, Wikipedia, and the local Ollama model need no
key. Food guidance is bundled with the app. The public Vercel preview needs a separately running Fastify
backend and a same-origin `/api` proxy to run live chat and monitoring.

## Local planning settings

`npm run dev` starts the Ollama path with Fastify and Vite. See the [run instructions](../README.md#run-the-local-ai-planner). Direct API runs use the values below. The Docker Compose demo still uses fixtures by default.

| Variable            | Local use                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `LLM_PROVIDER`      | Set to `ollama` for direct API runs. The legacy `gemini` provider requires its own key.          |
| `LLM_MODEL`         | Optional override. The default for Ollama is `qwen2.5:3b`.                                       |
| `OLLAMA_BASE_URL`   | Default `http://127.0.0.1:11434`.                                                                |
| `OLLAMA_TIMEOUT_MS` | Default 60000 ms. The deadline includes time waiting for the local model and the model response. |
| `LIVE_TRAVEL_DATA`  | Default 1. Set 0 to disable public travel data lookups.                                          |
| `LIVE_ROAD_ROUTING` | Default 0. Opt in to OSRM only when usage complies with the server policy.                       |

### Local model limits

Each trip gets one Ollama attempt. The API runs one inference at a time and
allows one other trip to wait within its own deadline. Additional overlapping
trips use the labeled deterministic fallback. This limit applies per Fastify
process. Browser and n8n sessions share it only when they use the same API.

The scheduler sends up to eight short stop names with rounded coordinates,
the day count, rain-day numbers from actual forecast data, and at most 200
characters of trip preferences when present. It asks for only one integer
per stop. The request uses a 2,048-token context, a 96-token output cap, and
keeps the model resident for five minutes after use. A critic revision does
not make another Ollama call. Timeouts, busy or unavailable inference, and
invalid schedules use the deterministic fallback. The persisted planner stage
includes elapsed, queue, load, prompt, and generation timings when Ollama
provides them.

The n8n event-stream request waits up to 120 seconds for the entire trip.
If you raise the Ollama deadline substantially, increase that n8n timeout
to leave time for research before planning. Run the browser and the
disposable n8n demo sequentially on a low-memory host.

## Existing configuration

| Name               | Used In                   | Required?                 | What Breaks Without It                  | Safe Default (Local Dev)       | Source / Where to Get                            |
| ------------------ | ------------------------- | ------------------------- | --------------------------------------- | ------------------------------ | ------------------------------------------------ |
| DATABASE_URL       | backend (Prisma, scripts) | Optional (in‑memory mode) | API runs only in memory, no persistence | (empty) – use in‑memory DB     | PostgreSQL instance, set in .env for persistence |
| PORT               | backend dev scripts       | Optional                  | API may not start on custom port        | 3000                           | any free port                                    |
| HOST               | backend server            | Optional                  | Binding address may be incorrect        | 127.0.0.1                      | any hostname                                     |
| WEB_ORIGIN         | backend (CORS)            | Required                  | CORS rejects frontend requests          | http://localhost:5173          | frontend URL                                     |
| SESSION_SECRET     | backend (cookies)         | Required for security     | Visitor cookie cannot be signed         | trippilot‑local‑visitor‑secret | generate a random secret                         |
| API_RATE_LIMIT_MAX | backend (rate limiting)   | Optional                  | Rate‑limit may be too low/high          | 120                            | any integer                                      |

| OPENTRIPMAP_KEY | backend (attractions) | Optional (demo) | Attractions fallback to fixtures | (empty) – fixtures used | OpenTripMap API key |
| GEOCODING_BASE_URL | backend | Optional | Local city catalogue | https://geocoding-api.open-meteo.com | Open-Meteo |
| HTTP_USER_AGENT | backend | Optional | Requests may be rejected | TripPilot/0.2 (student travel planner project) | any descriptive UA |
| WIKIPEDIA_BASE_URL | backend | Optional | Curated attraction catalogue | https://en.wikipedia.org | Wikipedia |
| VITE_ARCGIS_API_KEY | frontend | Optional | Keyless Esri tile host | | ArcGIS Location Platform |
| WEATHER_BASE_URL | backend (weather) | Optional (demo) | Weather data missing | https://api.open-meteo.com | Open-Meteo API |
| TICKETMASTER_API_KEY | backend (event listings) | Optional | The events panel links to an external search | (empty) | Server-side Discovery API key |
| ATTRACTIONS_BASE_URL | backend (attractions) | Optional (demo) | Fallback to fixtures | https://api.opentripmap.com | OpenTripMap API |
| ROUTING_BASE_URL | backend (routing) | Optional (demo) | Fallback to haversine estimate | https://router.project-osrm.org | OSRM public demo |
| REDIS_URL | backend (cache / queue) | Optional | No caching or BullMQ queue |
| VITE_DEMO_MODE | frontend (Vite) | Required | Frontend will always use live APIs | 1 (mock mode) | set in .env or .env.local |
| VITE_SITE_URL | frontend (site URL) | Required for production build | Build fails if not a valid URL | http://localhost:5173 | set to public site URL |
| VITE_API_PROXY_TARGET | frontend (dev proxy) | Optional | Proxy defaults to localhost:3000 |
| LLM_PROVIDER | backend (LLM wrapper) | Optional (demo) | Defaults to "gemini" |
| LLM_API_KEY | backend (LLM wrapper) | Optional (demo) | Mock LLM used when missing |
| LLM_MODEL | backend (LLM wrapper) | Optional | Defaults to "gemini-2.5-flash" |
| PLANNER_MAX_TOKENS | backend (planner) | Optional | Planner may exceed token limit |
| PLANNER_MAX_CALLS | backend (planner) | Optional | Planner may exceed call limit |
| DEMO_MODE | shared (config) | Required | Determines mock vs live mode |
| PLAYWRIGHT_BASE_URL | scripts (visual testing) | Optional | Playwright points to wrong server |
| VISUAL_BASELINE_DIR | scripts (visual testing) | Optional | Baseline directory missing |
| PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH | scripts (visual testing) | Optional | Chrome executable not found |
| EVAL_THRESHOLD | tests/eval | Optional | Eval may treat failures as pass |
| EVAL_CONCURRENCY | tests/eval | Optional | Concurrency level for eval runs |

## Table 2: External Services

| Service              | Used For               | Needs API Key?        | Free‑Tier Limits (if known)       | Fallback / Behaviour When Missing |
| -------------------- | ---------------------- | --------------------- | --------------------------------- | --------------------------------- |
| PostgreSQL           | Persistent run storage | No (self‑hosted)      | Local Docker instance – unlimited |
| Redis                | Cache / BullMQ queue   | No (self‑hosted)      | Local Docker – unlimited          |
| Open-Meteo Geocoding | Geocoding              | No                    | Non-commercial fair use           |
| Open‑Meteo           | Weather forecasts      | No                    | Non-commercial limits apply       |
| OpenTripMap          | Places & attractions   | Yes (OPENTRIPMAP_KEY) | 5 000 requests / day (free)       |

| OSRM public demo | Routing distances | No | Rate‑limited, best‑effort |
| Google Gemini (LLM) | Planner LLM calls | Yes (LLM_API_KEY) | Check the provider’s current terms |
| Google Gemini Vision (receipt extraction) | Receipt OCR | Yes (LLM_API_KEY) | Same free tier as Gemini |

_All external calls are wrapped with the resilience layer (timeout, retries, circuit‑breaker) and when `DEMO_MODE=1` the trip planning workflow uses deterministic fixtures without provider calls._

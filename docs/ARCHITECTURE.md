# TripPilot planning architecture

```mermaid
flowchart TD
  Browser["React / Vite trip form"] --> API["Fastify trip API"]
  N8N["Self-hosted n8n manual trigger or city webhook"] --> API
  API --> Validate["Validate request · Zod"]
  Validate --> Resolve["Research origin and destination"]
  Resolve -->|Multiple matches or unresolved location| Location["Choose a location or correct the city name"]
  Resolve --> Transport["Transport · fare and route estimates"]
  Resolve --> Accommodation["Accommodation · listed hotels"]
  Resolve --> Weather["Weather · Open-Meteo when available"]
  Resolve --> Attractions["Attractions · Wikipedia, catalogue fallback"]
  Resolve --> Food["Food and experiences · curated guide"]
  Transport --> Join["Join specialist results"]
  Accommodation --> Join
  Weather --> Join
  Attractions --> Join
  Food --> Join
  Join --> Budget["Select options and check budget"]
  Budget -->|Relax selection within limit| Budget
  Budget -->|Fits| Planner["Plan days from approved entities"]
  Planner <-->|Structured sightseeing schedule| Ollama["Local Ollama · qwen2.5:3b"]
  Planner --> Critic["Deterministic itinerary critic"]
  Critic -->|Revise within limit| Planner
  Critic -->|Pass| Result["Complete or partial plan"]
  Budget -->|Over cap after retry| Failure["Typed run failure"]
  Critic -->|Rejected after retry| Failure
  API --> Store["Run and stage repository · memory or PostgreSQL"]
  Result --> Store
  Failure --> Store
  API -->|Stage start, completion and final result via SSE| Browser
  API -->|Same run stream| N8N
```

Each specialist runs as a LangGraph node with shared Zod contracts. Five
specialists run concurrently after city resolution. Only itinerary scheduling
uses the model. It assigns a day number to each approved stop, with up to
two stops per day. Code builds the itinerary items,
applies the approved costs, and provides a labeled deterministic schedule
when the single model attempt times out, is unavailable, exceeds its usage
budget, or returns an invalid schedule. See [local model limits](ENV.md#local-model-limits)
for the timeout and concurrency settings. The critic checks IDs, date coverage,
selected stays and outbound transport, mode feasibility, costs and time overlap
where times are available.
An unresolved city, infeasible budget, or failed validation can stop a run.

| Specialist           | Execution        | Data                                                                             |
| -------------------- | ---------------- | -------------------------------------------------------------------------------- |
| City resolution      | Deterministic    | Open-Meteo Geocoding, local catalogue fallback                                   |
| Weather              | Provider adapter | Open-Meteo forecast                                                              |
| Attractions          | Provider adapter | Wikipedia search near the city; optional OpenTripMap key; curated fallback       |
| Food and experiences | Curated          | `shared/src/schemas/guide.js`                                                    |
| Transport            | Fare rules       | Sample flights and fare tables; over 12 h only if nothing quicker                |
| Accommodation        | Selection        | Wikivoyage hotel listings with estimated rates; categories where none are listed |     |
| Budget               | Arithmetic       | Round trip, stay, food, local travel, entries, 10% contingency                   |
| Itinerary            | Ollama plus code | Model returns a day per stop; `agents/schedule.js` builds the timed plan         |
| Critic               | Deterministic    | Entities, overlaps, duplicates, dates, budget, coverage, mode, rain              |

The Agent Control Center (`/app/control`) reads the persisted stage records
from `GET /api/trips/:runId/stages`.

The browser and n8n submit to `POST /api/trips`, keep the signed visitor
cookie and read `GET /api/trips/:runId/events`. The active API buffers
emitted events for late subscribers. Finished runs derive their replay from
stored stage records. `GET /api/trips/:runId` returns the stored result and
`GET /api/trips/:runId/stages` returns stage snapshots. n8n is a second client
of the same API. Its webhook accepts the same trip details with city names
as strings or city objects. The manual trigger preloads the Jaipur example.
Both return the itinerary, provenance, status and stage durations.

### City resolution

Exact name matches from Open-Meteo are filtered by any state or country given.
A city with at least 100,000 people and eight times the next candidate is chosen
automatically; otherwise the run returns `AMBIGUOUS_LOCATION` with choices.
Public calls use timeouts, validation, retry, circuit breakers and caching.
OpenStreetMap services (Nominatim, Photon, OSM tiles) are not used directly.
The optional `LIVE_ROAD_ROUTING=1` setting uses OSRM, which is OSM based; it is
off by default.

## Jaipur demo provenance

The classroom scenario uses New Delhi to Jaipur, India, two travelers, four
days starting three days from today, train preferred, and ₹30,000 total. Enter
those details in the planner or run the manual n8n example. The same scenario can complete with
`LIVE_TRAVEL_DATA=0`. This leaves Ollama local scheduling enabled and produces
a partial plan with weather marked unavailable.

- The city coordinates come from the repository catalogue. The sightseeing
  catalogue includes Hawa Mahal, City Palace, Jantar Mantar, Albert Hall Museum
  and Amber Fort. The provider identifies these as visitor attractions.
  Coordinates are stored in the catalogue. Hours and ticket prices are not
  refreshed. [Rajasthan Tourism Jaipur guide](https://www.tourism.rajasthan.gov.in/jaipur.html)
- Surface transport uses a fare table and available route data. The train is a
  mode estimate. Lodging entries are sample accommodation profiles in Bani Park
  and C-Scheme. Cost lines include estimated food, local travel, entry fees and
  a contingency buffer.
- With live data enabled, the forecast is labeled Open-Meteo or cached
  Open-Meteo when available. Runs outside the forecast window and provider
  failures omit weather. The critic does not reason from synthetic forecasts.
- The critic flags the return journey as unverified. The budget excludes the
  return leg and booking verification. The itinerary uses day-level scheduling.

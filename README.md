# TripPilot

[![CI status](https://github.com/DivayJainDJ/TripPilot/actions/workflows/ci.yml/badge.svg)](https://github.com/DivayJainDJ/TripPilot/actions/workflows/ci.yml)

TripPilot is a multi-agent travel planner built with React, Fastify, and LangGraph.
Enter your origin, destination, travel dates, group size, and budget to get a
checked day-by-day itinerary with an execution trace and labeled data sources.

## Run the local AI planner

Use Node.js 22 (on newer Node add `--engine-strict=false` to `npm ci`) and start Ollama locally. From the repository root, run:

```sh
npm ci
ollama pull qwen2.5:3b
npm run dev
```

Open the [trip planner](http://127.0.0.1:5173/app/plan), sign in with a local
demo account, and enter your origin, destination, dates, travelers, and total budget. Select **Plan this trip**. Open **Agent execution trace** for the graph stages
and **Data sources and estimates** for the itinerary's sources.

Vite runs on port 5173, Fastify on 3000, and Ollama on 11434 by default. The
local setup uses in-memory storage and requires no paid API keys. To use
different ports, run `PORT=3117 WEB_PORT=5197 npm run dev` and open port 5197.
See the [environment reference](docs/ENV.md) for model, storage, and API settings.

## Demo and status

See the [demo guide](DEMO_GUIDE.md), the [feature status](FEATURE_STATUS.md)
and the [screenshots](docs/screenshots/). Only the two cities are required;
assumed dates and budget are shown for confirmation. **Control** in the sidebar
shows what each LangGraph node did.

## Travel assistant

Open **Chats → New chat** for the assistant. Open **Explore**, **Dining**,
**Weather**, or **Stays** from the sidebar for a standalone search. On mobile,
these pages are in **More**. **Agents** is the page for scheduled watches.
In chat, ask for
restaurants in a city and follow up with a question about its weather or
attractions. For lodging, send check-in and checkout in YYYY-MM-DD format and
the number of travelers. Results show provenance and can be opened on Leaflet
or saved. Weather can start a rain watch, and any destination can open the
trip planner.

Common questions route directly to validated research. A local Ollama call
can classify less explicit questions when the model is free, with an
eight-second deadline and no retry. Provider data supplies the visible
research. Keep this tab open to retain the conversation.

Optional provider keys go in the root `.env`. See
[where to enter API keys](docs/ENV.md#where-to-enter-api-keys).

## Data and itinerary behavior

- Cities are geocoded with Open-Meteo Geocoding. A much larger city wins when
  names repeat; otherwise you choose.
- Attractions come from Wikipedia (CC BY-SA), with a labelled local catalogue
  as fallback. Weather comes from Open-Meteo for the dates it covers.
- Food, lodging areas, experiences and festivals are curated general guidance.
  Hotel names are a Wikivoyage snapshot (CC BY-SA) and guide photos come from
  Wikipedia. No restaurant, hotel, event or rating is presented as verified.
- Transport and lodging prices are estimates. The budget includes the return
  journey, assumed equal to the outbound fare.
- Ollama assigns stops to days. Code sets times, names and costs, and a
  deterministic critic validates the result.
- Set `DATABASE_URL` to keep trips and rain watches across restarts.

## Map

Leaflet over Esri dark and satellite basemaps. Set `VITE_ARCGIS_API_KEY` to a
free ArcGIS Location Platform key to use Esri's keyed service; without it the
legacy keyless Esri tile host is used.

## Other run modes

| Command or deployment            | Behavior                                                                                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev:mock`               | Browser-only demo using bundled fixtures.                                                                                                          |
| `LIVE_TRAVEL_DATA=0 npm run dev` | Fastify and local Ollama with public travel lookups disabled. Use a city covered by the local catalogue.                                           |
| `docker compose up --build`      | Backend and frontend demo, PostgreSQL, and Redis. See the [Docker and demo guide](docs/DEMO.md).                                                   |
| Vercel                           | Builds the frontend in browser demo mode by default. For a hosted backend, set `VITE_DEMO_MODE=0` and route same-origin `/api` traffic to Fastify. |

## n8n workflow

With Docker running, use `npm run demo:n8n` to start a temporary API, import the
[Jaipur workflow](n8n/jaipur-trip.json), and print the itinerary and agent trace.

For your own n8n instance, import and publish the workflow, start Fastify, and
send a JSON POST to `/webhook/trippilot-trip` with `origin`, `destination`,
`departureDate`, `returnDate`, `travelers`, and `budget`. Use future
dates in `YYYY-MM-DD` format. The optional `preferredModes` field accepts values
such as `["train"]`. Use the API address reachable from n8n in **Prepare trip
inputs**. The workflow defaults to `http://host.docker.internal:3000` for Docker
Desktop. Configure webhook authentication before exposing it publicly.

On HTTP 409, choose a name from `failure.location.choices`, update
the field identified by `failure.location.field`, and submit again.

## Checks and project layout

```sh
npm run check
npm run eval
```

`check` runs lint, Vitest, and the workspace production builds. `eval` runs
the fixture-based itinerary evaluation.

- [`frontend/`](frontend/) contains the React/Vite app.
- [`backend/`](backend/) contains the Fastify API, LangGraph stages, and providers.
- [`shared/`](shared/) contains Zod contracts and the city catalogue.
- [Architecture and data provenance](docs/ARCHITECTURE.md)
- [Photography and font credits](frontend/public/credits.md)

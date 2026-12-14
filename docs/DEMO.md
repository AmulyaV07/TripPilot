# Demo mode

TripPilot runs end to end with no API keys and no network calls. Every external
service (geocoding, weather, places, routing, flights, stays, events, the model)
is replaced by a recorded fixture.

## With Docker (whole stack)

You need Docker with Compose v2.

```bash
docker compose up --build
```

| Service  | URL                   | What it is                                       |
| -------- | --------------------- | ------------------------------------------------ |
| Web      | http://localhost:5173 | Vite build served by nginx                       |
| API      | http://localhost:3000 | Fastify, `/api/health` for a readiness check     |
| Postgres | localhost:5433        | `postgres` / `postgres`, database `trippilot`    |
| Redis    | internal only         | Watch scheduler queue inside the compose network |

The compose file sets `DEMO_MODE=1`, its own `DATABASE_URL` and `REDIS_URL`, and
applies the committed Prisma migrations on start. Postgres is published on 5433
so a local Postgres on 5432 does not collide, and Redis publishes no host port.
Every host port can be overridden: `API_PORT=3001 WEB_PORT=5174 POSTGRES_PORT=5434
docker compose up`. It never reads your hosted
credentials from `.env`, so a Supabase URL in there cannot be picked up by
accident. Uploaded trip files live in the `trippilot-media` volume.

To reset the database and reload demo rows:

```bash
docker compose up -d postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/trippilot npm run seed:demo
```

## Without Docker

```bash
npm install
npm run dev:mock   # frontend only, fixtures, no backend
npm run dev        # API + live frontend (uses your own DATABASE_URL if set)
```

`npm run dev` needs an LLM key only when `DEMO_MODE=0`; with `DEMO_MODE=1` (the
default in `.env.example`) the mock model answers and nothing leaves the machine.
With no `DATABASE_URL` the API keeps runs in memory, which is enough for a demo.

## Switching to live mode

Set `DEMO_MODE=0` plus `LLM_API_KEY`, keep a reachable `DATABASE_URL`, and
rebuild the containers. Flights and stays stay fixtures — they are labelled
indicative and estimated either way.

## Deployed demo (Vercel)

The frontend builds with `VITE_DEMO_MODE` unset, which selects the offline mock
client, so the hosted site works with no API next to it. If you host the API
somewhere and want the hosted site to use it, set `VITE_DEMO_MODE=0` and
`VITE_API_PROXY_TARGET` (or serve the API behind the same origin at `/api`).

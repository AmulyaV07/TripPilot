# Demo guide

## Before class (5 minutes)

1. Start **Ollama** and **Docker Desktop**. Once: `ollama pull qwen2.5:3b`.
2. In the project folder, first time only:
   `npm ci --engine-strict=false` then `copy .env.example .env`
   and set in `.env`:

   ```
   VITE_DEMO_MODE=0
   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/trippilot
   OLLAMA_TIMEOUT_MS=120000
   ```

   (This laptop already has a working `.env`.)

3. `docker compose up -d postgres`
4. `npm run dev`, then open http://127.0.0.1:5173 and sign up with any local demo account.
5. Plan one trip as a warm-up so the model is loaded. Needs internet.

## The demo (about 8 minutes)

1. **Home.** "Twelve capabilities, one shared trip." Point at the labels: Ollama, API, Rules, Curated.
2. **Plan.** Enter only _Bengaluru_ and _Jaipur_. Press **Plan this trip**. Show that it proposes dates and a budget and waits. Press **Confirm and plan**.
3. **Result.** Show the live agent trace and the planner label (`Ollama (qwen2.5:3b)`).
4. **Open the plan.** Walk day 1 (departure, check-in, sight, dinner, night) and the last day (check-out, return). Show the budget breakdown.
5. **Show map.** Click a marker for its Wikipedia link. Switch to **Satellite view**.
6. **Control** (sidebar). Open the `planner` row: **Input** is the exact prompt, **Output** is the model's raw JSON. Then show the `critic` row.
7. Tabs: **Budget** (savings), **Transport**, **Route & schedule**, **Validation** (data reliability).
8. **Dining** and **Weather** in the sidebar: the city is already filled in.
9. **Guides** (top bar). Open a city guide for photos, then save a place and share it from **Saved**.
10. **Agents.** Create a Jaipur rain watch a few days ahead, wait up to a minute, open **Scan history**.
11. **Trips.** Restart `npm run dev` if you like; the saved trip is still there.
12. Optional fallback proof: quit Ollama, plan again. The plan completes and says **Deterministic fallback**.

## Explaining it to the professor

- **Orchestration:** a LangGraph state graph. Validate → geocode → five specialists in parallel → join → budget (relaxes twice) → planner → critic (can send back twice) → finalise.
- **Where is the AI?** One bounded call to a local 3B model that clusters stops into days. Names, prices, dates and times are set by code, so the model cannot invent them. The other "agents" are deterministic specialists, and the UI says so.
- **Why that design?** A small local model is unreliable at arithmetic and facts; restricting it and validating its output keeps the plan trustworthy.
- **n8n:** a second client of the same API, not a second planner: in Git Bash run `MSYS2_ARG_CONV_EXCL=/bin/sh sh scripts/demo-n8n.sh` (needs Docker; the image is already downloaded on this laptop).

## If something goes wrong

| Problem                                                            | Fix                                                          |
| ------------------------------------------------------------------ | ------------------------------------------------------------ |
| Sidebar plan page says "available in the app connected to Fastify" | Start with `npm run dev`, not `dev:mock`.                    |
| Port 3000 or 5173 in use                                           | Close the old terminal or node process.                      |
| "City lookup is unavailable"                                       | Check internet, retry.                                       |
| Deterministic fallback appears                                     | Check `ollama list`; the first call after start can be slow. |
| No internet                                                        | Show the screenshots in `docs/screenshots/`.                 |

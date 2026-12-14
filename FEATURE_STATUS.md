# TripPilot feature status

Verified on 2026-12-14 (Windows 11, Node 24, Ollama `qwen2.5:3b`, PostgreSQL 16 in Docker).

**Only one component uses an LLM:** the planner asks Ollama which day each stop goes on.
(The chat assistant may also ask Ollama to classify an unclear question.)
Everything else is deterministic code, an external API, or curated data.

| #   | Capability            | Status  | LLM       | Data and limits                                                                                                                                                                                                                                         |
| --- | --------------------- | ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | AI Trip Planner       | WORKING | Yes       | Model assigns days; code adds times, meals, nights, return leg and costs. Overfull days are rebalanced and labelled. Labelled deterministic fallback if Ollama fails.                                                                                   |
| 2   | Destination Research  | WORKING | No        | Wikipedia within 20 km, keyword filtered, so an odd entry can slip through. Curated catalogue on failure. No opening hours or ticket prices.                                                                                                            |
| 3   | Weather Intelligence  | WORKING | No        | Open-Meteo. Only the forecast window (about 16 days) is covered.                                                                                                                                                                                        |
| 4   | Transport Advisor     | PARTIAL | No        | Fare-table and sample-flight estimates; with live data on, a domestic flight over 350 km without a sample is estimated from distance, so it does not show that a direct flight exists. Not timetables or quotes. Return fare assumed equal to outbound. |
| 5   | Accommodation Advisor | PARTIAL | No        | Named hotels from a Wikivoyage snapshot (CC BY-SA); they may be out of date. Rates are estimates. No availability or booking. Price categories where none are listed (for example Goa).                                                                 |
| 6   | Food & Dining         | PARTIAL | No        | Curated dishes and areas for 18 cities, generic elsewhere. No restaurant listings or ratings.                                                                                                                                                           |
| 7   | Events & Experiences  | PARTIAL | No        | Cultural ideas and annual festivals, labelled as not date-verified. Dated listings need a Ticketmaster key (not tested).                                                                                                                                |
| 8   | Budget Optimizer      | WORKING | No        | Round-trip transport, stay, food, local travel, entry fees, 10% contingency and savings tips. All planning estimates (food is ₹300 per person per day).                                                                                                 |
| 9   | Route & Schedule      | WORKING | Days only | Nearest-next ordering; travel time estimated from straight-line distance. No road directions.                                                                                                                                                           |
| 10  | Critic / Validation   | WORKING | No        | Unknown entities, overlaps, duplicates, dates, budget, coverage, mode feasibility, rain warnings. Does not check opening hours.                                                                                                                         |
| 11  | Travel Monitoring     | WORKING | No        | Open-Meteo rain watches with scan history and in-app alerts, while the backend runs. Flight-price watches unsupported in live mode.                                                                                                                     |
| 12  | Agent Control Center  | WORKING | No        | Stored LangGraph stage records: status, duration, inputs, outputs, source, fallback.                                                                                                                                                                    |

## Other items

| Item                                     | Status                   | Note                                                                                                                                                                                                                                             |
| ---------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Map                                      | WORKING                  | Esri dark and satellite basemaps. Without `VITE_ARCGIS_API_KEY` it uses Esri's legacy keyless tile host, whose terms of use I could not confirm. For compliant use, add a free ArcGIS Location Platform key. The keyed host has not been tested. |
| Guides and inspiration                   | WORKING                  | 23 guides. City photos and places are a Wikipedia snapshot, refreshed with `node scripts/fetch-travel-content.mjs`.                                                                                                                              |
| Share a saved place                      | WORKING                  | Device share sheet, or copies the link.                                                                                                                                                                                                          |
| Saved trips                              | WORKING                  | Persisted in PostgreSQL when `DATABASE_URL` is set; in memory otherwise.                                                                                                                                                                         |
| n8n workflow                             | WORKING                  | `npm run demo:n8n` ran New Delhi → Jaipur through n8n 3.5.6 with Ollama. In Git Bash on Windows use `MSYS2_ARG_CONV_EXCL=/bin/sh sh scripts/demo-n8n.sh`.                                                                                        |
| Trip media upload on Windows             | UNSUPPORTED              | `media.test.js` fails with HTTP 500. It failed before this work.                                                                                                                                                                                 |
| Hosted site (trippilot-lovat.vercel.app) | UNSUPPORTED for planning | Frontend preview only and not updated by this work. Ollama and the API run locally.                                                                                                                                                              |

## Test results

- `npm test`: 320 passed, 1 failed (media upload above), 1 skipped.
- `npm run lint`, `npm run build`: clean.
- `node tests/eval/eval.js`: 24 of 24.
- `npx playwright test`: 48 passed. `-c playwright.live.config.js`: 8 passed (fixture backend).
- Live API runs: 12 routes between Delhi, Mumbai, Kolkata, Ranchi, Bengaluru, Jaipur, Lucknow, Chennai, Hyderabad, Pune and Patna all completed.
- Live browser check: guides, home photos, hotel names and sharing.

#!/usr/bin/env sh
# Runs an isolated API and imports and executes the Jaipur workflow in Docker.
set -eu
cd "$(dirname "$0")/.."
if ! command -v docker >/dev/null 2>&1; then
  if [ -x /Applications/Docker.app/Contents/Resources/bin/docker ]; then
    PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
    export PATH
  fi
fi
docker info >/dev/null
demo_dir=$(mktemp -d)
api_pid=
cleanup() {
  if [ -n "$api_pid" ]; then kill "$api_pid" 2>/dev/null || true; fi
  rm -rf "$demo_dir"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

demo_port=${TRIPPILOT_N8N_PORT:-3103}
case "$demo_port" in
  ''|*[!0-9]*) echo 'TRIPPILOT_N8N_PORT must be a port number.' >&2; exit 1 ;;
esac
if curl -s --max-time 1 "http://127.0.0.1:$demo_port/api/health" >/dev/null; then
  echo "Demo port $demo_port is already in use. Set TRIPPILOT_N8N_PORT to a free port." >&2
  exit 1
fi

HOST=0.0.0.0 PORT=$demo_port DATABASE_URL= REDIS_URL= WATCH_SCHEDULER=off \
  DEMO_MODE=0 LLM_PROVIDER=ollama LLM_MODEL=qwen2.5:3b \
  node backend/src/server.js >"$demo_dir/api.log" 2>&1 &
api_pid=$!
attempt=0
until curl -fsS --max-time 1 "http://127.0.0.1:$demo_port/api/health" >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 30 ] || ! kill -0 "$api_pid" 2>/dev/null; then
    cat "$demo_dir/api.log" >&2
    exit 1
  fi
  sleep 1
done

sed "s/host.docker.internal:3000/host.docker.internal:$demo_port/" \
  n8n/jaipur-trip.json >"$demo_dir/jaipur-trip.json"
if ! docker run --rm --add-host=host.docker.internal:host-gateway \
  --mount "type=bind,src=$demo_dir,dst=/workflows,readonly" \
  -e N8N_DIAGNOSTICS_ENABLED=false -e N8N_VERSION_NOTIFICATIONS_ENABLED=false \
  --entrypoint /bin/sh docker.n8n.io/n8nio/n8n:3.5.6 -ec \
  'n8n import:workflow --input=/workflows/jaipur-trip.json >&2 && n8n execute --id=TripPilotJaipur01 --rawOutput' \
  >"$demo_dir/execution.log"; then
  echo 'n8n import or execution failed.' >&2
  exit 1
fi
# n8n raw output contains every node, including the transient visitor cookie.
# Print only the final node, which contains the trip plan and stage summaries.
node --input-type=module - "$demo_dir/execution.log" <<'JS'
import { readFileSync } from "node:fs";
const output = readFileSync(process.argv[2], "utf8");
const jsonStart = output.search(/^\{/m);
const jsonEnd = output.lastIndexOf("\n}");
const execution = JSON.parse(output.slice(jsonStart, jsonEnd + 2));
const result = execution.data.resultData;
const plan = result.runData["Read itinerary and agent trace"]?.at(-1)?.data?.main?.[0]?.[0]?.json;
if (!plan || execution.status !== "success" || plan.status === "failed") {
  console.error(plan?.failure?.message ?? result.error?.message ?? "n8n did not produce a trip.");
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(plan, null, 2));
}
JS

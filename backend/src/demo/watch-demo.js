// A local CLI diagnostic that runs one real forecast check through the watch service.
import { createMemoryRepository } from "../api/repository.js";
import { loadConfig } from "../config.js";
import { createToolset } from "../tools/index.js";
import { createWatchService } from "../watch/service.js";

const config = loadConfig();
const city = process.argv[2] ?? "Jaipur, Rajasthan, India";
const date =
  process.argv[3] ??
  new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const tools = createToolset({ config });
const repository = createMemoryRepository();
const service = createWatchService({ config, tools, repository });
service.assertAvailable("weather-alert");
const { matches } = await tools.geocode.run({ city });
if (matches.length !== 1) {
  throw new Error("Use a city, state and country that identify one location.");
}
const [match] = matches;
const ownerId = "visitor-cli";
const watch = await service.createWatch(ownerId, {
  kind: "weather-alert",
  schedule: "daily",
  target: {
    type: "weather-alert",
    lat: match.lat,
    lng: match.lng,
    placeName: match.displayName,
    locationSource:
      match.source === "fixtures" ? "local city catalogue" : match.source,
    startDate: date,
    endDate: date,
  },
});
const tick = await service.tick();
const checks = await repository.listWatchChecks(ownerId, watch.id);
const alerts = await repository.listWatchUpdates(ownerId, watch.id);
console.log(
  JSON.stringify(
    {
      city: match.displayName,
      locationSource: watch.target.locationSource,
      tick,
      checks,
      alerts,
    },
    null,
    2,
  ),
);
if (checks[0]?.outcome === "error") process.exitCode = 1;

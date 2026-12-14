// Wikipedia photos for guide covers and places, looked up by name.
import cities from "@trippilot/shared/fixtures/city-guides" with { type: "json" };

const byName = new Map(
  cities.flatMap(({ places }) =>
    places
      .filter((place) => place.image)
      .map((place) => [place.name.toLowerCase(), place]),
  ),
);
const byCity = new Map(
  cities.map(({ city, places }) => [
    city.toLowerCase(),
    places.find((place) => place.image),
  ]),
);

export const placePhoto = (name) =>
  byName.get(String(name ?? "").toLowerCase()) ?? null;
export const cityPhoto = (city) =>
  byCity.get(
    String(city ?? "")
      .split(",")[0]
      .trim()
      .toLowerCase(),
  ) ?? null;

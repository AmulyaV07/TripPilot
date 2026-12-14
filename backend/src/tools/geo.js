// Computes great-circle distances for route fallbacks.
const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export function haversineKm(from, to) {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(dLng / 2) ** 2;
  const distance = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
  return Math.round(distance * 10) / 10;
}

export function nearestCity(cities, point, maxKm = 120) {
  let best = null;
  for (const city of cities) {
    const distance = haversineKm(point, city);
    if (distance <= maxKm && (!best || distance < best.distanceKm)) {
      best = { ...city, distanceKm: distance };
    }
  }
  return best;
}

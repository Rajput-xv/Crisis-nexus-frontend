const EARTH_RADIUS_KM = 6371;
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

const radians = (degrees) => (degrees * Math.PI) / 180;

export function distanceKm(from, to) {
  const dLat = radians(to.lat - from.lat);
  const dLng = radians(to.lng - from.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function bearing(from, to) {
  const dLng = radians(to.lng - from.lng);
  const east = Math.sin(dLng) * Math.cos(radians(to.lat));
  const north =
    Math.cos(radians(from.lat)) * Math.sin(radians(to.lat)) -
    Math.sin(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.cos(dLng);
  return ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360;
}

export const direction = (from, to) => COMPASS[Math.round(bearing(from, to) / 45) % 8];

export const byDistance = (origin, items = []) =>
  items
    .map((item) => ({ ...item, distance: distanceKm(origin, item) }))
    .filter(({ distance }) => distance >= 0) // drops rows without coordinates
    .sort((a, b) => a.distance - b.distance);

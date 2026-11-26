// Geometry: pure maths, no map code.
import type { LatLng, Person } from './types';

// The geometric middle: the average of everyone's position.
export function getCentre(list: Person[]): LatLng {
  let totalLat = 0;
  let totalLong = 0;
  for (const person of list) {
    totalLat = totalLat + person.lat;
    totalLong = totalLong + person.long;
  }
  return [totalLat / list.length, totalLong / list.length];
}

// Straight-line distance in metres between two points on the Earth
// (the "haversine" formula, which accounts for the Earth being round).
export function distanceInMetres(a: LatLng, b: LatLng): number {
  const EARTH_RADIUS = 6_371_000; // metres
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const dLat = toRadians(b[0] - a[0]);
  const dLong = toRadians(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a[0])) * Math.cos(toRadians(b[0])) * Math.sin(dLong / 2) ** 2;

  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(h));
}

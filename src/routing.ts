// Real driving times and routes from OSRM (a routing engine built on OpenStreetMap roads).
// Docs: https://project-osrm.org/docs/v5.24.0/api/
// The public demo server is for light use only, so answers are cached.
//
// Note: OSRM's times assume empty roads (no live traffic). Real Jakarta trips can take
// longer, but the comparison between people stays fair because everyone gets the same model.
import { readCache, writeCache } from './cache';
import type { LatLng } from './types';

const OSRM_URL = 'https://router.project-osrm.org';
const CACHE_MS = 24 * 60 * 60 * 1000; // roads don't change often: keep for a day

// OSRM wants "longitude,latitude" (the other way round from Leaflet!), joined with ";".
function toOsrmCoords(points: LatLng[]): string {
  return points.map(([lat, long]) => `${long.toFixed(5)},${lat.toFixed(5)}`).join(';');
}

async function getJson(url: string): Promise<any> {
  const cached = readCache<any>(`osrm:${url}`, CACHE_MS);
  if (cached) return cached;

  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`OSRM answered ${response.status}`);

  const data = await response.json();
  if (data.code !== 'Ok') throw new Error(`OSRM says: ${data.code}`);

  writeCache(`osrm:${url}`, data);
  return data;
}

export type TravelTimes = {
  // seconds[i][j] = driving time from origin i to destination j (Infinity if no road)
  seconds: number[][];
  // Where OSRM actually put each destination: it moves points onto the nearest road.
  snapped: LatLng[];
};

// Driving times from every origin to every destination, in ONE request ("table" service).
export async function getTravelTimes(origins: LatLng[], destinations: LatLng[]): Promise<TravelTimes> {
  const all = [...origins, ...destinations];
  const sources = origins.map((_, i) => i).join(';'); // "0;1;2"
  const targets = destinations.map((_, i) => origins.length + i).join(';'); // "3;4;5;…"

  const url = `${OSRM_URL}/table/v1/driving/${toOsrmCoords(all)}?sources=${sources}&destinations=${targets}&annotations=duration`;
  const data = await getJson(url);

  return {
    seconds: data.durations.map((row: (number | null)[]) => row.map((s) => s ?? Infinity)),
    snapped: data.destinations.map((d: any) => [d.location[1], d.location[0]] as LatLng),
  };
}

export type Route = {
  path: LatLng[]; // the road line to draw
  seconds: number;
  metres: number;
};

// The actual road route between two points ("route" service).
export async function getRoute(from: LatLng, to: LatLng): Promise<Route> {
  const url = `${OSRM_URL}/route/v1/driving/${toOsrmCoords([from, to])}?overview=simplified&geometries=geojson`;
  const data = await getJson(url);
  const route = data.routes[0];

  return {
    // GeoJSON is [long, lat]; Leaflet wants [lat, long], so swap each pair.
    path: route.geometry.coordinates.map(([long, lat]: [number, number]) => [lat, long] as LatLng),
    seconds: route.duration,
    metres: route.distance,
  };
}

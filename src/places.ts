// Talking to the Overpass API to find real places (OpenStreetMap data).
// Docs: https://wiki.openstreetmap.org/wiki/Overpass_API
import { readCache, writeCache } from './cache';
import { distanceInMetres } from './centre';
import type { Cafe, CafeResult, LatLng } from './types';

// Public Overpass servers, tried in order until one answers.
// The main server (overpass-api.de) is often overloaded, and the wiki says
// to "use alternatives if possible", so it goes last.
const OVERPASS_SERVERS = [
  'https://ovp.dresel.systems/api-as/interpreter', // Asia region, close to Jakarta
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

// Give up on one server after this long and try the next.
const TIMEOUT_MS = 10_000;

// Remember answers for an hour, so reloading the page doesn't ask the servers again.
// The Overpass docs ask apps to "cache and rate-limit calls".
const CACHE_MS = 60 * 60 * 1000;

// Find up to 10 cafés within `radius` metres of a location.
export async function findCafes(lat: number, long: number, radius = 1000): Promise<CafeResult> {
  // nwr = nodes, ways and relations. Some cafés are mapped as a single point (node),
  // others as a building outline (way). `out center` gives every result one lat/lon.
  const query = `[out:json][timeout:25];nwr["amenity"="cafe"](around:${radius},${lat},${long});out center 10;`;

  const cached = readCache<CafeResult>(`overpass:${query}`, CACHE_MS);
  if (cached) {
    // JSON turns dates into text, so turn it back into a Date.
    cached.updatedAt = cached.updatedAt ? new Date(cached.updatedAt) : null;
    return cached;
  }

  for (const server of OVERPASS_SERVERS) {
    try {
      const response = await fetch(server, {
        method: 'POST',
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      // 429 = too many requests, 502/504 = server busy. Try the next server.
      if (!response.ok) {
        console.log(`Overpass ${server} answered ${response.status}, trying the next one`);
        continue;
      }

      const data = await response.json();
      const result: CafeResult = {
        cafes: toCafes(data.elements, [lat, long]),
        // When this server last copied data from OpenStreetMap, e.g. "2026-11-24T21:21:23Z"
        updatedAt: new Date(data.osm3s.timestamp_osm_base),
        server: new URL(server).hostname, // "ovp.dresel.systems"
      };
      writeCache(`overpass:${query}`, result);
      return result;
    } catch (error) {
      // No answer at all (timeout or network error). Try the next server.
      console.log(`Overpass ${server} did not answer, trying the next one`);
    }
  }

  console.log('All Overpass servers are busy. Try again later.');
  return { cafes: [], updatedAt: null, server: null };
}

// Turn Overpass's raw results into our own Cafe shape, nearest first.
function toCafes(elements: any[], centre: LatLng): Cafe[] {
  const cafes: Cafe[] = [];
  for (const element of elements) {
    const tags = element.tags ?? {};
    // A node has lat/lon itself; a way or relation has them inside `center`.
    const lat: number = element.lat ?? element.center.lat;
    const long: number = element.lon ?? element.center.lon; // Overpass says "lon", we say "long"

    cafes.push({
      id: `${element.type}/${element.id}`,
      name: tags.name ?? 'Unnamed café',
      lat,
      long,
      distance: distanceInMetres(centre, [lat, long]),
      branch: tags.branch,
      address: toAddress(tags),
      openingHours: tags.opening_hours,
      cuisine: tags.cuisine?.replaceAll('_', ' ').replaceAll(';', ', '),
      website: tags.website ?? tags['contact:website'],
      phone: tags.phone ?? tags['contact:phone'],
      wifi: tags.internet_access === 'wlan' || tags.internet_access === 'yes',
      outdoorSeating: tags.outdoor_seating === 'yes',
      takeaway: tags.takeaway === 'yes',
    });
  }

  // Nearest first: sort compares two cafés and puts the smaller distance first.
  cafes.sort((a, b) => a.distance - b.distance);
  return cafes;
}

// Build "Jalan Cipinang Jaya II E 12" from the separate addr:* tags, if there are any.
function toAddress(tags: Record<string, string>): string | undefined {
  const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
  const parts = [street, tags['addr:city']].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : undefined;
}

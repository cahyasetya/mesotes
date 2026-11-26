// The starting point. It only wires the other files together:
// the details live in the other files (see the README's project structure).
import type { Marker } from 'leaflet';
import { createMap } from './map';
import { people } from './people';
import { getCentre } from './centre';
import { findFairSpot, type FairSpot } from './fairness';
import { getRoute, getTravelTimes } from './routing';
import { findCafes } from './places';
import {
  addCafeMarker,
  addFairSpotMarker,
  addPersonMarker,
  addRouteLine,
} from './markers';
import {
  createCafeDetail,
  highlightCafe,
  showCafes,
  showDataUpdated,
  showFairResult,
  showPeople,
  showStatus,
} from './ui';
import type { LatLng } from './types';

const map = createMap('map');
const homes: LatLng[] = people.map((p) => [p.lat, p.long]);

// 1. People: pins on the map + the list in the panel
for (const person of people) {
  addPersonMarker(map, person);
}
showPeople(people);
map.fitBounds(homes, { padding: [60, 60] }); // zoom so everyone is visible

// 2. Geometric middle (average position). Not drawn on the map: it's used to show
//    how unfair "the middle of the map" would be, and as a fallback for cafés.
const centre = getCentre(people);

// 3. The fairest spot by real driving time (OSRM + maximin search)
showStatus('Finding the fairest spot…');

let spot: FairSpot | null = null;
try {
  const found = await findFairSpot(people);
  spot = found;
  addFairSpotMarker(map, found.location);

  // Everyone's trip to the geometric middle too, to show the difference
  const middle = await getTravelTimes(homes, [centre]);
  const middleTimes = middle.seconds.map((row) => row[0]);

  showPeople(people, found.times);
  showFairResult(found, people, middleTimes);
  showStatus(null);

  // Draw each person's real road route to the spot (all at the same time)
  const worstIndex = found.times.indexOf(found.longest);
  const routes = await Promise.all(homes.map((home) => getRoute(home, found.location)));
  routes.forEach((route, i) => addRouteLine(map, route.path, people[i], i === worstIndex));
} catch (error) {
  console.log('Fair spot search failed:', error);
  showStatus('Could not reach the routing server. Showing cafés near the middle of the map instead.', true);
}

// 4. Cafés near the fair spot (or near the geometric middle if the search failed)
const searchAround: LatLng = spot ? spot.location : centre;
let result = await findCafes(searchAround[0], searchAround[1], 1000);
if (result.updatedAt !== null && result.cafes.length === 0) {
  // A server answered but found nothing within 1 km: look a bit further.
  result = await findCafes(searchAround[0], searchAround[1], 2500);
}

// Remember each café's marker by its id, so a list click can open the right one.
const cafeMarkers = new Map<string, Marker>();

for (const cafe of result.cafes) {
  const marker = addCafeMarker(map, cafe, createCafeDetail(cafe));
  cafeMarkers.set(cafe.id, marker);

  // Clicking the ☕ on the map highlights its row in the list.
  marker.on('popupopen', () => highlightCafe(cafe.id));
  marker.on('popupclose', () => highlightCafe(''));
}

// Clicking a row in the list flies the map to that café and opens its details.
showCafes(result.cafes, (cafe) => {
  map.flyTo([cafe.lat, cafe.long], 17, { duration: 0.8 });
  map.once('moveend', () => cafeMarkers.get(cafe.id)?.openPopup());
});

showDataUpdated(result.updatedAt, result.server);

// Everything that gets drawn on top of the map: pins, the fair spot, routes, cafés.
// The look comes from CSS classes in style.css (.marker--person, .marker--fair, …).
import L from 'leaflet';
import type { Cafe, LatLng, Person } from './types';

export function addPersonMarker(map: L.Map, person: Person): L.Marker {
  const icon = L.divIcon({
    className: `marker marker--person color-${person.color}`,
    html: person.name.charAt(0), // first letter: 'Budi' → 'B'
    iconSize: [32, 32],
    iconAnchor: [16, 39], // the pin's tip sits on the location
  });

  return L.marker([person.lat, person.long], { icon }).addTo(map).bindTooltip(person.name);
}

// A café marker. `detail` is the card shown in a popup when it's clicked
// (built by createCafeDetail() in ui.ts).
export function addCafeMarker(map: L.Map, cafe: Cafe, detail: HTMLElement): L.Marker {
  const icon = L.divIcon({
    className: 'marker marker--place',
    html: '☕',
    iconSize: [24, 24],
  });

  return L.marker([cafe.lat, cafe.long], { icon })
    .addTo(map)
    .bindTooltip(cafe.name)
    .bindPopup(detail, { className: 'cafe-popup', maxWidth: 280, offset: [0, -6] });
}

// The fairest meeting spot: a big gold ☕.
export function addFairSpotMarker(map: L.Map, spot: LatLng): L.Marker {
  const icon = L.divIcon({
    className: 'marker marker--fair',
    html: '☕',
    iconSize: [44, 44],
  });

  return L.marker(spot, { icon, zIndexOffset: 1000 }) // drawn above the café markers
    .addTo(map)
    .bindTooltip('Fairest spot');
}

// A person's real road route to the meeting spot, in their colour.
export function addRouteLine(map: L.Map, path: LatLng[], person: Person, isWorst: boolean): L.Polyline {
  const worst = isWorst ? ' route-line--worst' : '';
  return L.polyline(path, { className: `route-line color-${person.color}${worst}` }).addTo(map);
}

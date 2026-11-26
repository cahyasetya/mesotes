// Creating the Leaflet map.
import L from 'leaflet';

const JAKARTA: [number, number] = [-6.2, 106.82];

export function createMap(elementId: string): L.Map {
  const map = L.map(elementId).setView(JAKARTA, 12);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors',
  }).addTo(map);

  return map;
}

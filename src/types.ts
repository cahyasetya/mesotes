// Shapes of the data used across the app.
// Other files import these with: import type { Person } from './types';

// A position on the map: [latitude, longitude]
export type LatLng = [number, number];

export type Person = {
  name: string;
  lat: number;
  long: number;
  color: number; // 1–5, matches the CSS classes .color-1 … .color-5
};

export type Cafe = {
  id: string; // OpenStreetMap id, e.g. "node/123456"
  name: string;
  lat: number;
  long: number;
  distance: number; // metres from where we searched (the fair spot)

  // Details from OpenStreetMap tags. A `?` means "may be missing":
  // many cafés on the map only have a name.
  branch?: string; // e.g. "Mall Bassura"
  address?: string;
  openingHours?: string; // e.g. "Mo-Su 10:00-22:00"
  cuisine?: string; // e.g. "coffee shop"
  website?: string;
  phone?: string;
  wifi: boolean;
  outdoorSeating: boolean;
  takeaway: boolean;
};

// What findCafes() gives back: the cafés, plus where and how fresh the data is.
// updatedAt and server are null when no server answered.
export type CafeResult = {
  cafes: Cafe[];
  updatedAt: Date | null;
  server: string | null;
};

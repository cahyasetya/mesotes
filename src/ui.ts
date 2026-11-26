// Updating the side panel (HTML) from TypeScript.
// The elements are in index.html; their styles are in style.css.
import type { FairSpot } from './fairness';
import type { Cafe, Person } from './types';

// ---------------------------------------------------------------------------
// People card
// ---------------------------------------------------------------------------

// Fill the People card with one row per person: coloured dot + name.
// If `times` is given (seconds, one per person), also show each person's trip,
// and highlight the person with the longest trip.
export function showPeople(people: Person[], times?: number[]): void {
  const list = document.querySelector<HTMLUListElement>('#people-list');
  if (!list) return;

  list.replaceChildren(); // empty it first, so calling this twice doesn't list everyone twice

  const longest = times ? Math.max(...times) : null;

  people.forEach((person, index) => {
    const item = document.createElement('li');
    item.className = 'list-item';

    const dot = document.createElement('span');
    dot.className = `list-item-dot color-${person.color}`;

    const name = document.createElement('span');
    name.className = 'list-item-name';
    name.textContent = person.name;

    item.append(dot, name);

    if (times) {
      const trip = document.createElement('span');
      trip.className = 'list-item-meta';
      trip.textContent = formatMinutes(times[index]);
      item.append(trip);

      if (times[index] === longest) item.classList.add('is-worst');
    }

    list.append(item);
  });
}

// ---------------------------------------------------------------------------
// Status line ("Finding the fairest spot…", errors)
// ---------------------------------------------------------------------------

// Show a message, or hide the line when `text` is null.
export function showStatus(text: string | null, isError = false): void {
  const element = document.querySelector<HTMLElement>('#status');
  if (!element) return;

  element.textContent = text ?? '';
  element.hidden = text === null;
  element.classList.toggle('status--error', isError);
}

// ---------------------------------------------------------------------------
// Fairest spot card
// ---------------------------------------------------------------------------

// A spot counts as "fair" when the longest and shortest trips are this close.
const FAIR_GAP_SECONDS = 10 * 60;

// Fill the result card. `middleTimes` are everyone's trips to the geometric
// middle (the middle of the map), so we can show how much fairer the spot is.
export function showFairResult(spot: FairSpot, people: Person[], middleTimes: number[] | null): void {
  const section = document.querySelector<HTMLElement>('#result-section');
  const longest = document.querySelector<HTMLElement>('#stat-longest');
  const gap = document.querySelector<HTMLElement>('#stat-gap');
  const verdict = document.querySelector<HTMLElement>('#stat-verdict');
  const compare = document.querySelector<HTMLElement>('#stat-compare');
  if (!section || !longest || !gap || !verdict || !compare) return;

  const gapSeconds = spot.longest - spot.shortest;
  const worst = people[spot.times.indexOf(spot.longest)];

  longest.textContent = formatMinutes(spot.longest);
  gap.textContent = formatMinutes(gapSeconds);

  const isFair = gapSeconds <= FAIR_GAP_SECONDS;
  verdict.textContent = isFair
    ? '✅ Fair: everyone drives about the same'
    : `⚠️ ${worst.name} still drives the longest`;
  verdict.classList.toggle('verdict--fair', isFair);
  verdict.classList.toggle('verdict--unfair', !isFair);

  if (middleTimes) {
    const middleLongest = Math.max(...middleTimes);
    const middleWorst = people[middleTimes.indexOf(middleLongest)];
    compare.textContent =
      `The middle of the map would make ${middleWorst.name} drive ${formatMinutes(middleLongest)}. ` +
      'Driving times assume no traffic.';
  } else {
    compare.textContent = 'Driving times assume no traffic.';
  }

  section.hidden = false;
}

// ---------------------------------------------------------------------------
// Cafés card
// ---------------------------------------------------------------------------

// Fill the Cafés card with one clickable row per café: name + distance.
// `onSelect` is a function main.ts gives us; we call it when a row is clicked.
export function showCafes(cafes: Cafe[], onSelect: (cafe: Cafe) => void): void {
  const list = document.querySelector<HTMLUListElement>('#places-list');
  if (!list) return;

  list.replaceChildren();

  if (cafes.length === 0) {
    list.dataset.empty = 'No cafés found nearby.';
    return;
  }

  for (const cafe of cafes) {
    const item = document.createElement('li');

    // A <button> (not a plain <li>) so it also works with the keyboard: Tab + Enter.
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'list-item list-item--button';
    button.dataset.cafeId = cafe.id; // lets highlightCafe() find this row later

    const name = document.createElement('span');
    name.className = 'list-item-name';
    name.textContent = `☕ ${cafe.name}`;

    const distance = document.createElement('span');
    distance.className = 'list-item-meta';
    distance.textContent = formatDistance(cafe.distance);

    button.append(name, distance);
    button.addEventListener('click', () => onSelect(cafe));

    item.append(button);
    list.append(item);
  }
}

// Highlight one café row (and un-highlight the others).
export function highlightCafe(id: string): void {
  const rows = document.querySelectorAll<HTMLElement>('#places-list [data-cafe-id]');
  for (const row of rows) {
    row.classList.toggle('is-selected', row.dataset.cafeId === id);
  }
}

// ---------------------------------------------------------------------------
// Café detail (shown in a popup on the map)
// ---------------------------------------------------------------------------

// Build the detail card for one café. Only the details OpenStreetMap has are shown.
// We use textContent (never innerHTML) because names come from the internet:
// this way, text like "<script>" is shown as text instead of running.
export function createCafeDetail(cafe: Cafe): HTMLElement {
  const card = document.createElement('div');
  card.className = 'cafe-detail';

  const title = document.createElement('h3');
  title.className = 'cafe-detail-title';
  title.textContent = cafe.name;
  card.append(title);

  if (cafe.branch) {
    card.append(detailLine('cafe-detail-subtitle', cafe.branch));
  }

  card.append(detailLine('cafe-detail-row', `📍 ${formatDistance(cafe.distance)} from the meeting spot`));

  if (cafe.address) card.append(detailLine('cafe-detail-row', `🏠 ${cafe.address}`));
  if (cafe.openingHours) card.append(detailLine('cafe-detail-row', `🕒 ${cafe.openingHours}`));
  if (cafe.cuisine) card.append(detailLine('cafe-detail-row', `🍽️ ${cafe.cuisine}`));
  if (cafe.phone) card.append(detailLine('cafe-detail-row', `📞 ${cafe.phone}`));

  // Small tags for yes/no features
  const features: string[] = [];
  if (cafe.wifi) features.push('Wi-Fi');
  if (cafe.outdoorSeating) features.push('Outdoor seating');
  if (cafe.takeaway) features.push('Takeaway');
  if (features.length > 0) {
    const tags = document.createElement('div');
    tags.className = 'cafe-detail-tags';
    for (const feature of features) {
      tags.append(detailLine('cafe-detail-tag', feature, 'span'));
    }
    card.append(tags);
  }

  // Links
  const links = document.createElement('div');
  links.className = 'cafe-detail-links';
  links.append(
    link('Directions', `https://www.google.com/maps/dir/?api=1&destination=${cafe.lat},${cafe.long}`),
    link('OpenStreetMap', `https://www.openstreetmap.org/${cafe.id}`),
  );
  if (cafe.website && cafe.website.startsWith('http')) {
    links.append(link('Website', cafe.website));
  }
  card.append(links);

  return card;
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

// Show when the café data was last updated, e.g.
// "Café data: OpenStreetMap as of 25 Nov 2026, 04:21 WIB (via ovp.dresel.systems)"
export function showDataUpdated(updatedAt: Date | null, server: string | null): void {
  const element = document.querySelector<HTMLElement>('#data-updated');
  if (!element) return;

  if (updatedAt === null) {
    element.textContent = 'Café data: no server answered. Try again later.';
  } else {
    const time = updatedAt.toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    });
    element.textContent = `Café data: OpenStreetMap as of ${time} WIB (via ${server})`;
  }

  element.hidden = false;
}

// ---------------------------------------------------------------------------
// Small helpers (not exported: only this file uses them)
// ---------------------------------------------------------------------------

// 754 seconds → "13 min", 4000 → "1 h 7 min"
function formatMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

// 350 → "350 m", 1240 → "1.2 km"
function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}

function detailLine(className: string, text: string, tag: 'p' | 'span' = 'p'): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function link(text: string, href: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.className = 'cafe-detail-link';
  a.href = href;
  a.textContent = text;
  a.target = '_blank'; // open in a new tab
  a.rel = 'noopener noreferrer';
  return a;
}

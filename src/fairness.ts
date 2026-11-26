// Finding the fairest meeting spot with Rawls' maximin rule:
// "a choice is only as fair as it is to the person worst off".
//
//   maximin score = the LONGEST trip anyone has to make
//   best spot     = the spot with the SMALLEST maximin score
//
// We can't test every point in Jakarta, so we do a grid search:
//   1. Lay a 7 × 7 grid of candidate spots over the area around everyone.
//   2. Ask OSRM for everyone's driving time to every candidate (one request).
//   3. Keep the candidate whose longest trip is shortest.
//   4. Zoom in: lay a finer 5 × 5 grid around that winner and repeat once.
import { getTravelTimes } from './routing';
import type { LatLng, Person } from './types';

export type FairSpot = {
  location: LatLng;
  times: number[]; // seconds, one per person (same order as the people list)
  longest: number; // seconds: the worst-off person's trip (the maximin score)
  shortest: number; // seconds
};

export async function findFairSpot(people: Person[]): Promise<FairSpot> {
  const homes: LatLng[] = people.map((p) => [p.lat, p.long]);

  // Pass 1: a coarse grid over the box that contains everyone.
  const lats = homes.map((h) => h[0]);
  const longs = homes.map((h) => h[1]);
  const box = {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLong: Math.min(...longs),
    maxLong: Math.max(...longs),
  };
  const coarse = makeGrid(box, 7);
  const first = await bestOf(homes, coarse.points);

  // Pass 2: a finer grid around the winner, one coarse step wide in each direction.
  const fine = makeGrid(
    {
      minLat: first.location[0] - coarse.stepLat,
      maxLat: first.location[0] + coarse.stepLat,
      minLong: first.location[1] - coarse.stepLong,
      maxLong: first.location[1] + coarse.stepLong,
    },
    5,
  );
  const second = await bestOf(homes, fine.points);

  // The fine search should win, but keep whichever is actually better.
  return isBetter(second, first) ? second : first;
}

// Ask OSRM for all trips at once, then pick the fairest candidate.
async function bestOf(homes: LatLng[], candidates: LatLng[]): Promise<FairSpot> {
  const { seconds, snapped } = await getTravelTimes(homes, candidates);

  let best: FairSpot | null = null;

  for (let c = 0; c < candidates.length; c++) {
    // Everyone's trip to candidate c: one number per person
    const times = homes.map((_, person) => seconds[person][c]);
    const spot: FairSpot = {
      location: snapped[c], // the point OSRM moved onto a real road
      times,
      longest: Math.max(...times),
      shortest: Math.min(...times),
    };
    if (best === null || isBetter(spot, best)) best = spot;
  }

  if (best === null || best.longest === Infinity) {
    throw new Error('No reachable meeting spot found');
  }
  return best;
}

// Maximin: the shorter longest-trip wins. If two spots are within 1 minute of each
// other, prefer the one where everyone together drives less.
function isBetter(a: FairSpot, b: FairSpot): boolean {
  if (Math.abs(a.longest - b.longest) > 60) return a.longest < b.longest;
  return sum(a.times) < sum(b.times);
}

function sum(numbers: number[]): number {
  return numbers.reduce((total, n) => total + n, 0);
}

type Box = { minLat: number; maxLat: number; minLong: number; maxLong: number };

// size × size evenly spaced points covering the box (edges included).
function makeGrid(box: Box, size: number) {
  const stepLat = (box.maxLat - box.minLat) / (size - 1);
  const stepLong = (box.maxLong - box.minLong) / (size - 1);

  const points: LatLng[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      points.push([box.minLat + row * stepLat, box.minLong + col * stepLong]);
    }
  }
  return { points, stepLat, stepLong };
}

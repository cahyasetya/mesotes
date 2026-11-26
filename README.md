# Mesotes

> *"Virtue is a mean between two vices."* — Aristotle

**Mesotes** (μεσότης) is Aristotle's idea of the *golden mean*: the right point between two extremes.
This app does the same thing for meetups. It finds the **fairest meeting point** for a group of friends in Jakarta, judged by **real travel time** rather than the middle of the map.

```
   👤 Andi (Tanah Abang)          👤 Budi (Monas)
          ╲  22 min          18 min ╱
           ╲                       ╱
            ╲     ☕ mesotes       ╱
             ╲   (fair spot)     ╱
              ╲       │         ╱
                      │ 24 min
                ✖ geometric middle
                  (looks fair, but it's a
                   50-min traffic jam for Budi)
                      │
                👤 Citra (Blok M)

   longest trip: 24 min   gap: 6 min   ✅ fair
```

---

## Why not just use the middle of the map?

Roads, rivers, toll gates, and Jakarta traffic bend travel time.
The point that looks central on a map can be 10 minutes away for one person and an hour away for another.

Mesotes uses **Rawls' maximin principle**: a choice is only as fair as it is to the person worst off.

```
maximin score = the LONGEST trip anyone has to make
best spot     = the spot with the SMALLEST maximin score
```

---

## Features

- 🗺️ Interactive OpenStreetMap of Jakarta
- 👤 Drop and drag 2–5 people on the map
- ✖ Compares with the geometric middle (centroid): how long the worst trip would be there
- 🚗 Real driving times via OSRM
- ⚖️ Finds the fairest spot with a maximin search
- ☕ Suggests real cafés and restaurants near the spot, using OSM data via Overpass

---

## Roadmap

| # | Milestone | Concept learned | Status |
|---|---|---|---|
| 1 | Map with draggable people | lat/long, map tiles | 🟡 map + people done, dragging next |
| 2 | Geometric middle (centroid) | averaging points on a sphere | ✅ |
| 3 | Real driving times (OSRM) | travel time vs straight-line distance | ✅ |
| 4 | Fair spot search (maximin) | grid search, fairness scoring | ✅ |
| 5 | Nearby places (Overpass API) | querying map data | ✅ |
| 6 | Deploy to GitHub Pages | static hosting, CI with GitHub Actions | ⬜ |

---

## Tech stack

| Part | Tool |
|---|---|
| Language | TypeScript |
| Dev server and bundler | [Bun](https://bun.sh) |
| Map rendering | [Leaflet](https://leafletjs.com) |
| Map tiles | [OpenStreetMap](https://www.openstreetmap.org) |
| Routing | [OSRM](https://project-osrm.org) public demo server |
| Places | [Overpass API](https://overpass-api.de) |
| Hosting | GitHub Pages |

Everything runs **in the browser**. There's no backend, no database, and no API keys.

---

## Getting started

```bash
git clone https://github.com/<you>/mesotes.git
cd mesotes
bun install
bun ./index.html
```

Open the local URL Bun prints, and drag the people around.

---

## Project structure

```
mesotes/
├── index.html        # page skeleton (entry point for Bun)
├── src/
│   ├── main.ts       # starting point: wires the pieces together
│   ├── types.ts      # data shapes: Person, Cafe, LatLng
│   ├── people.ts     # the people on the map
│   ├── map.ts        # creates the Leaflet map
│   ├── markers.ts    # pins, fair spot ☕, routes, café markers
│   ├── centre.ts     # geometric middle + straight-line distance (pure maths)
│   ├── routing.ts    # OSRM: driving times and road routes
│   ├── fairness.ts   # maximin grid search for the fairest spot
│   ├── cache.ts      # localStorage cache for the free servers
│   ├── places.ts     # Overpass API: nearby cafés (with a 1-hour cache)
│   ├── ui.ts         # side panel: people list, café list, café details
│   └── style.css     # layout + marker styles
├── package.json
└── .github/
    └── workflows/
        └── deploy.yml   # build with Bun → publish to GitHub Pages
```

---

## Deploying

Every push to `main` builds the site with Bun in GitHub Actions and publishes `dist/` to GitHub Pages:

```
git push ──► GitHub Actions: bun install → bun build → dist/ ──► https://<you>.github.io/mesotes
```

One-time setup: go to **Settings → Pages → Source** and choose **GitHub Actions**.

---

## Fair use of free services

Mesotes relies on free community services, so please be kind to them:

- **OSM tiles** are for light use only, and the "© OpenStreetMap contributors" credit must stay visible.
- **OSRM demo server** is for testing and light use, not heavy traffic.
- **Overpass API**: keep queries small and don't spam requests.

If usage grows, switch to self-hosted or paid providers.

---

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Name inspired by Aristotle's *Nicomachean Ethics*; fairness rule inspired by John Rawls' *A Theory of Justice*

---

*Built to learn geometry, maps, and TypeScript by making something useful.*

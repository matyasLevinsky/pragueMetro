# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Interactive visualizer for Prague's public transit network built on top of OpenStreetMap. The goal is to display existing metro lines (A, B, C), proposed new lines (D and E), and model alternative transit modes (deep Soviet-style heavy metro, light metro, light rail, BRT, etc.) to explore how they would change connectivity across the city.

## Tech Stack

- **Vite + TypeScript** — build tooling and language
- **Leaflet.js** — map rendering, tiles from OpenStreetMap
- No UI framework; plain TypeScript to keep it lean

## Commands

```bash
npm install                          # install dependencies
npm run dev                          # start dev server (localhost:5173)
npm run build                        # production build into dist/
node scripts/download-transit-data.mjs  # refresh cached OSM data
```

## Architecture

### Data flow
1. On load, fetch pre-downloaded JSON from `public/data/` (metro.json, trams.json)
2. Parse OSM relation members into `TransitLine` objects (ways → coordinate segments)
3. Render trams first, then metro on top, then proposed lines on top of that
4. Proposed lines (D, E, alternatives) live in `src/routes/proposed/` as TypeScript since they don't exist in OSM

### Key directories
- `src/map/` — Leaflet map init, OSM tile layer, Prague centre (50.0755, 14.4378)
- `src/data/` — `overpass.ts` loads JSON from `public/data/`; `parser.ts` converts to `TransitLine[]`
- `src/layers/` — Leaflet rendering; metro=5px solid, trams=2.5px semi-transparent, proposed=dashed
- `src/routes/proposed/` — TypeScript files defining hypothetical/planned lines
- `public/data/` — cached Overpass responses (metro.json, trams.json); refresh with the download script

### OSM data notes
- Prague's administrative area in OSM: `relation["name"="Praha"]["admin_level"="4"]`
- The Overpass API returns route relations with `out geom` — way member geometry is inline, no need for a second query to resolve node coordinates
- Each metro line has two relations (one per direction); parser groups by `mode:ref` key to merge them

### Transit mode taxonomy
| Mode | OSM tag | Render weight |
|------|---------|---------------|
| `subway` | `route=subway` | 5 px solid |
| `tram` | `route=tram` | 2.5 px semi-transparent |
| `light_metro` | custom (proposed) | 5 px dashed |
| `light_rail` | custom (proposed) | 2.5 px dashed |

### Proposed lines
Defined in `src/routes/proposed/*.ts` as `TransitLine` objects with `status: 'proposed' | 'under_construction' | 'alternative'`. Coordinates are [lat, lon] pairs (Leaflet convention). Line D coordinates are approximate and should be verified against official DPP alignment documents.

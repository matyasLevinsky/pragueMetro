# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Interactive visualiser for Prague's public transit network built on top of OpenStreetMap. The goal is to display existing metro lines (A, B, C), the under-construction Line D, and future proposed lines (E, alternatives), and model how they change connectivity and surrounding land values across the city.

## Tech Stack

- **Vite + TypeScript** — build tooling and language
- **MapLibre GL** — map rendering, tiles from OpenFreeMap (liberty style)
- No UI framework; plain TypeScript to keep it lean

## Commands

```bash
npm install                              # install dependencies
npm run dev                              # start dev server (localhost:5173)
npm run build                            # production build into dist/
node scripts/download-transit-data.mjs   # refresh cached OSM data (metro + trams + boundary)
```

## Architecture

### Data flow
1. On load, fetch pre-downloaded JSON from `public/data/` (metro.json, trams.json, prague-boundary.json)
2. Parse OSM relations into `TransitLine` and `MetroStop` objects
3. Render order: trams → proposed lines → existing metro on top
4. Proposed/planned lines live in `src/routes/proposed/` as TypeScript (not in OSM)

### Key directories
- `src/map/` — MapLibre GL map init (`index.ts`), style overrides and boundary mask (`style.ts`)
- `src/data/` — `overpass.ts` type definitions + fetch helpers; `parser.ts` converts OSM data to `TransitLine[]` and `MetroStop[]`
- `src/layers/` — MapLibre GL rendering: `metro.ts` (lines + outlines), `stops.ts` (circles + labels), `landValue.ts` (heatmap)
- `src/routes/proposed/` — TypeScript files defining planned/hypothetical lines; `lineD.ts` uses Catmull-Rom spline smoothing and defines its own stop list
- `src/ui/` — `layerControls.ts` renders the bottom-left layer toggle panel
- `public/data/` — cached Overpass responses; refresh with the download script

### OSM data notes
- Metro query fetches relations **and** stop node tags in one call: `relation[...]->.routes; .routes out geom; node(r.routes:"stop"); out tags`
- Each metro line has two relations (one per direction); parser uses direction-1 geometry only (tracks are ~15 m apart)
- Stop merging: pair direction-1 stop[i] with direction-2 stop[n-1-i], compute midpoint, snap to nearest point on line geometry

### Transit mode taxonomy
| Mode | Source | Line width | Style |
|------|--------|------------|-------|
| `subway` (existing) | OSM | 7 px + 9 px lightened outline | solid |
| `subway` (proposed/construction) | `src/routes/proposed/` | 7 px | alternating-colour dash |
| `tram` | OSM | 2.5 px | semi-transparent solid |
| `light_metro` / `light_rail` | custom (proposed) | 7 px / 2.5 px | alternating-colour dash |

### Layer ID conventions
All transit layers follow `transit-layer-{mode}-{ref}` with optional suffixes:
- `-outline` — lightened halo layer drawn below existing subway lines
- `-bg` — solid light base layer drawn below proposed dashed lines

`buildLayerGroups` in `main.ts` detects planned lines by checking `parts[3]` (the ref) is not in `{A, B, C}`, which correctly handles suffix variants.

### Proposed lines (`src/routes/proposed/`)
- Defined as `TransitLine` objects; coordinates in `[lat, lon]` pairs
- May include a `stops?: MetroStop[]` field for pre-defined stop markers (used by Line D)
- `lineD.ts` generates smooth geometry via `catmullRom()` applied to 10 station control points

### Map style overrides (`src/map/style.ts`)
Applied once after `style.load`. Key overrides:
- Background (bare ground): dark cold grey `#4E5A64`
- Outside-city mask: darker cold grey `#38424A`
- Greenery (landcover/landuse/park fills): dark forest green `#364F3A`, fill-outline suppressed
- Roads: warm grey `#5E5448`; casings hidden
- Buildings: warm orange `#B07858`, outline `#C8A888`
- Water/waterway: dark steel blue `#3A5068`
- All POI icons (`source-layer: poi`): hidden
- All symbol text: `#F5F5F5` with dark halo
- District lines: white at 55% opacity; city boundary: white

### UI theme
- Font: Syne 800 (display title), Barlow Condensed 500/600 (all UI labels) — loaded from Google Fonts
- Panel colours: `#0F0F16` background, `#1E1E2C` border, `#E8E3D5` text
- Both panels (header + layer controls) animate in with a slide-from-left on load
- Layer controls panel: thin 3 px colour-stripe left edge per row as swatch

### Layer controls (`src/ui/layerControls.ts`)
`createLayerControls(map, groups)` builds a floating panel (bottom-left) with checkbox toggles.
Each `LayerGroup` has `{ id, label, color?, layerIds }`. Toggling calls `map.setLayoutProperty` for every layer in the group.
Groups are assembled in `main.ts` after all transit layers are rendered. The Metro group explicitly lists both the outline and main layer IDs for A/B/C to ensure both are toggled together.
Checkbox initial state is derived from the actual layer `visibility` layout property (supports layers that start hidden, like the land-value heatmap).

### Land-value modelling layer (`src/layers/landValue.ts`)
`renderLandValueLayer(map, stops)` adds a MapLibre `heatmap` layer (`land-value-heatmap`) sourced from all metro stop positions.
- Source: `land-value-source` — GeoJSON FeatureCollection of stop points (equal weight 1)
- Radius: interpolated by zoom level to approximate the ~800 m land-value catchment area (9 px at z9 → 360 px at z15)
- Intensity: scales up with zoom (0.3 → 2.2) so the halo appears spatially consistent
- Colour: transparent → gold → orange → deep red (higher density = closer to station = higher premium)
- Starts hidden; toggled via the "Land value premium" row with a gold–orange–red gradient swatch

This is an experimental repo. I am having an app coded for me, trying out if Sonnet 4.6 is enough.

# About

A visualiser for the metro and tram public transit in Prague. I will be using it to model new metro lines in Prague, hoping to create an interactive web-app that allows for modelling the effect of the multiplication of surrounding land values for the financing of new public transit. Inspired by public transit videos of Hong Kong I saw on YouTube.

## Claude completed tasks

- [x] Add toggles for the different layers we are currently displaying, e.g. for the trams, the water, the metro, the planned metro, the built areas etc.
  - Floating layer-controls panel (bottom-left) in `src/ui/layerControls.ts`.
  - Groups: Metro (tricolor swatch), Metro stops, Planned lines, Trams, Buildings, Water, Districts.
  - Each group uses checkboxes; toggling calls `map.setLayoutProperty` on all layers in the group.

- [x] Merge each metro line's two directional relations into one unified line with a single stop per station.
  - Parser uses only direction-1 geometry as the canonical track (two tracks are ~15 m apart, imperceptible at city scale).
  - Stops: midpoint of the two directional platforms, then snapped to the nearest point on the rendered line geometry.
  - Stop names fetched via updated Overpass query (`node(r.routes:"stop"); out tags`).
  - Station labels rendered as a MapLibre symbol layer (`metro-stop-labels`), visible from zoom 12.

- [x] Implement the Prague metro visual theme (Čitelná Praha / DPP identity).
  - Dark UI panels (`#0F0F16`) with Syne 800 display font and Barlow Condensed UI labels.
  - Header: "Metro Praha" with A/B/C/D line pips.
  - Layer panel: dark, rounded corners, thin line-colour left-edge accent per row.
  - Map palette: dark cold-grey unbuilt ground, dark forest green parks, warm-orange buildings, near-black roads, dark steel-blue water, dark grey outside-city mask, white district and city-boundary lines.
  - All map text overridden to `#F5F5F5` with dark halo; POI icon layer hidden.
  - Metro lines: 7 px coloured line + 9 px lightened-colour outline halo.

- [x] Add Line D (under construction) with all 10 planned stations.
  - Smooth Catmull-Rom spline geometry through station control points (no zigzag).
  - Alternating dark-blue / light-blue dash rendering (solid light base + dashed dark top layer).
  - All 10 stops rendered with labels: Náměstí Míru → Náměstí Bratří Synků → Pankrác → Olbrachtova → Nádraží Krč → Nemocnice Krč → Nové Dvory → Libuš → Písnice → Depo Písnice.

## Claude completed tasks

- [x] Remove parking, gas pumps, parcel boxes, shops etc from the map even when zoomed in. Keep public transit stops, tourist information, photo points, and anything interesting for pedestrians and cyclists.
  - All base-map POI layers (`source-layer: poi`) remain blanket-hidden.
  - Two new custom layers (`poi-selective-circles`, `poi-selective-labels`) are added in `src/map/style.ts` after the style-override loop.
  - Filter keeps only: `bus`, `railway`, `aerialway`, `entrance` (transit); `attraction`, `art_gallery`, `castle`, `zoo`, `information` (tourist/cultural); `park`, `bicycle` (outdoor/cyclist).
  - Circles coloured by category (blue = transit, amber = tourist, green = outdoor); labels appear from zoom 15.
  - "Points of interest" toggle group added to the layer-controls panel (amber swatch).

## Claude nightly tasks

- [ ] Create a land-value modelling layer — visualise how proximity to metro stations multiplies surrounding property values.

This is a experimental repo. I am having a app coded for me, trying out if Sonnet 4.6 is enough. 

# About

This is a visualiser for the metro and tram public transit in Prague. I will be using it to model new metro lines in Prague, hopeing to create a interactive web-app, that allows for modeling the effect of the multiplication of surrounding land values, for the financing of new public transit. Inspired by public transit videos of Honkong i saw on youtube. 

## Claude nightly tasks
- [ ] Currently each metro consists of two lines, one for each direction. For simplicitys sake, i want to merge them into one per line. This line should be a bit thicker, and run in the middle between the current lines. It will have one stop instead of one per direction. You can determine the position of these stops by first drawing the new metro-line and then drawing a line between the two old stops. Where that line crosses the newly computed metro line, the stop should be. Also please add labels to these stops, you may use the web to get their names.
- [ ] Create a basic UI for the site, try to get inspired by the new visual identity of the prague metro. Sadly you will have to deduce it from photos, the designmanual is not public. See here: https://pid.cz/citelna-praha-prvni-stanice-metra-v-novych-barvach/
- [ ] Remove parking, gas pumps, parcel boxes, shops etc from the map, even when zoomed in. Keep public transit stops, tourist information, photo points, and anything that is interesting for pedestrians and cyclists.

## Claude completed tasks
- [x] Add toggles for the different layers we are currently displaying, eg. for the trams, the water, the metro, the planned metro, the build areas etc. Try to make it intuitive.
  - Implemented a floating layer-controls panel (bottom-left) in `src/ui/layerControls.ts`.
  - Groups: Metro (tricolor swatch), Metro stops, Planned lines, Trams, Buildings, Water, Districts.
  - Each group uses checkboxes; toggling calls `map.setLayoutProperty` on all layers in the group.
  - Layer IDs are collected by scanning `map.getStyle().layers` after all data is rendered, so new lines added in future will be picked up automatically.

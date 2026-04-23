import { initMap } from './map';
import { applyStyleOverrides, applyBoundaryMask } from './map/style';
import { fetchMetroLines, fetchTramLines, fetchPragueBoundary } from './data/overpass';
import { parseTransitLines, parseMetroStops } from './data/parser';
import { renderTransitLines } from './layers/metro';
import { renderMetroStops } from './layers/stops';
import { getProposedLines } from './routes';
import { createLayerControls, type LayerGroup } from './ui/layerControls';
import type { Map } from 'maplibre-gl';
import './style.css';

function buildLayerGroups(map: Map, hasMetro: boolean, hasTrams: boolean): LayerGroup[] {
  const allLayers = map.getStyle().layers;
  const allLayerIds = allLayers.map(l => l.id);

  // Tram transit layers added dynamically
  const tramIds = allLayerIds.filter(id => id.startsWith('transit-layer-tram'));

  // Planned/proposed subway layers: subway-* except A/B/C
  const existingRefs = new Set(['A', 'B', 'C']);
  const plannedIds = allLayerIds.filter(id =>
    (id.startsWith('transit-layer-subway-') || id.startsWith('transit-layer-light_metro-') || id.startsWith('transit-layer-light_rail-')) &&
    !existingRefs.has(id.split('-').pop() ?? '')
  );

  // Building fill layers (2D footprints) from base map
  const buildingIds = allLayers
    .filter(l => (l as Record<string, unknown>)['source-layer'] === 'building' && l.type === 'fill')
    .map(l => l.id);
  if (map.getLayer('landuse_residential')) buildingIds.push('landuse_residential');

  // Water layers from base map
  const waterIds = allLayers
    .filter(l => (l as Record<string, unknown>)['source-layer'] === 'water')
    .map(l => l.id);

  const groups: LayerGroup[] = [];

  if (hasMetro) {
    groups.push({
      id: 'metro',
      label: 'Metro',
      // Tricolor swatch: A green | B yellow | C red
      color: 'linear-gradient(90deg, #00A650 33%, #FFD200 33% 66%, #EF2323 66%)',
      layerIds: ['transit-layer-subway-A', 'transit-layer-subway-B', 'transit-layer-subway-C']
        .filter(id => !!map.getLayer(id)),
    });
    groups.push({
      id: 'stops',
      label: 'Metro stops',
      color: '#CCCCCC',
      layerIds: map.getLayer('metro-stops') ? ['metro-stops'] : [],
    });
  }

  if (plannedIds.length > 0) {
    groups.push({
      id: 'planned',
      label: 'Planned lines',
      color: '#1570EF',
      layerIds: plannedIds,
    });
  }

  if (hasTrams && tramIds.length > 0) {
    groups.push({
      id: 'trams',
      label: 'Trams',
      color: '#C07000',
      layerIds: tramIds,
    });
  }

  if (buildingIds.length > 0) {
    groups.push({
      id: 'buildings',
      label: 'Buildings',
      color: '#F0C896',
      layerIds: buildingIds,
    });
  }

  if (waterIds.length > 0) {
    groups.push({
      id: 'water',
      label: 'Water',
      color: '#AAD3DF',
      layerIds: waterIds,
    });
  }

  if (map.getLayer('prague-districts')) {
    groups.push({
      id: 'districts',
      label: 'Districts',
      color: '#888888',
      layerIds: ['prague-districts'],
    });
  }

  return groups;
}

async function main() {
  const map = initMap('app');
  await new Promise<void>(resolve => map.once('style.load', resolve));

  applyStyleOverrides(map);
  renderTransitLines(map, getProposedLines());

  const ring = await fetchPragueBoundary().catch(err => {
    console.error('Boundary load failed:', err);
    return null;
  });
  if (ring) {
    const lons = ring.map(c => c[0]);
    const lats = ring.map(c => c[1]);
    const PAD = 0.01;
    map.setMaxBounds([
      [Math.min(...lons) - PAD, Math.min(...lats) - PAD],
      [Math.max(...lons) + PAD, Math.max(...lats) + PAD],
    ]);
    applyBoundaryMask(map, ring);
  }

  const [metroData, tramData] = await Promise.all([
    fetchMetroLines().catch(err => { console.error('Metro load failed:', err); return null; }),
    fetchTramLines().catch(err => { console.error('Tram load failed:', err); return null; }),
  ]);

  if (tramData) renderTransitLines(map, parseTransitLines(tramData));
  if (metroData) {
    renderTransitLines(map, parseTransitLines(metroData));
    renderMetroStops(map, parseMetroStops(metroData));
  }

  createLayerControls(map, buildLayerGroups(map, !!metroData, !!tramData));
}

main();

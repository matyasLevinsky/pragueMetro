import { initMap } from './map';
import { applyStyleOverrides, applyBoundaryMask } from './map/style';
import { fetchMetroLines, fetchTramLines, fetchPragueBoundary } from './data/overpass';
import { parseTransitLines, parseMetroStops } from './data/parser';
import { renderTransitLines } from './layers/metro';
import { renderMetroStops } from './layers/stops';
import { renderLandValueLayer } from './layers/landValue';
import { getProposedLines } from './routes';
import { createLayerControls, type LayerGroup } from './ui/layerControls';
import type { Map } from 'maplibre-gl';
import './style.css';

function createHeader(): void {
  const header = document.createElement('div');
  header.className = 'metro-header';
  header.innerHTML = `
    <div class="metro-header-eyebrow">Pražská integrovaná doprava</div>
    <div class="metro-header-title">Metro Praha</div>
    <div class="metro-header-lines">
      <span class="metro-line-badge">
        <span class="metro-line-pip" style="background:#00A650"></span>A
      </span>
      <span class="metro-line-badge">
        <span class="metro-line-pip" style="background:#FFD200"></span>B
      </span>
      <span class="metro-line-badge">
        <span class="metro-line-pip" style="background:#EF2323"></span>C
      </span>
      <span class="metro-line-badge">
        <span class="metro-line-pip" style="background:#1570EF"></span>D
      </span>
    </div>
  `;
  document.getElementById('app')?.appendChild(header);
}

function buildLayerGroups(map: Map, hasMetro: boolean, hasTrams: boolean): LayerGroup[] {
  const allLayers = map.getStyle().layers;
  const allLayerIds = allLayers.map(l => l.id);

  // Tram transit layers added dynamically
  const tramIds = allLayerIds.filter(id => id.startsWith('transit-layer-tram'));

  // Planned/proposed subway layers: subway-* except A/B/C.
  // parts[3] is the ref (index after 'transit','layer',mode) — handles -outline/-bg suffixes correctly.
  const existingRefs = new Set(['A', 'B', 'C']);
  const plannedIds = allLayerIds.filter(id => {
    if (!id.startsWith('transit-layer-subway-') && !id.startsWith('transit-layer-light_metro-') && !id.startsWith('transit-layer-light_rail-')) return false;
    const ref = id.split('-')[3];
    return ref !== undefined && !existingRefs.has(ref);
  });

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
      layerIds: ['A', 'B', 'C'].flatMap(ref =>
        [`transit-layer-subway-${ref}-outline`, `transit-layer-subway-${ref}`].filter(id => !!map.getLayer(id))
      ),
    });
    groups.push({
      id: 'stops',
      label: 'Metro stops',
      color: '#CCCCCC',
      layerIds: ['metro-stops', 'metro-stop-labels'].filter(id => !!map.getLayer(id)),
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

  if (map.getLayer('land-value-heatmap')) {
    groups.push({
      id: 'landvalue',
      label: 'Land value',
      color: 'linear-gradient(90deg, rgba(255,210,60,0.5) 0%, rgba(255,100,0,0.9) 100%)',
      layerIds: ['land-value-heatmap'],
    });
  }

  return groups;
}

async function main() {
  createHeader();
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

  const proposedStops = getProposedLines().flatMap(l => l.stops ?? []);

  if (metroData) {
    renderTransitLines(map, parseTransitLines(metroData));
    renderMetroStops(map, [...parseMetroStops(metroData), ...proposedStops]);
  } else {
    renderMetroStops(map, proposedStops);
  }

  const allStops = metroData
    ? [...parseMetroStops(metroData), ...proposedStops]
    : proposedStops;

  // Insert the heatmap below all transit lines so they remain clearly readable.
  const firstTransitId = map.getStyle().layers
    .map(l => l.id)
    .find(id => id.startsWith('transit-layer-'));
  renderLandValueLayer(map, allStops, firstTransitId);

  createLayerControls(map, buildLayerGroups(map, !!metroData, !!tramData));
}

main();

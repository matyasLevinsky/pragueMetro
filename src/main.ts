import { initMap } from './map';
import { applyStyleOverrides, applyBoundaryMask } from './map/style';
import { fetchMetroLines, fetchTramLines, fetchPragueBoundary } from './data/overpass';
import { parseTransitLines, parseMetroStops } from './data/parser';
import { renderTransitLines } from './layers/metro';
import { renderMetroStops } from './layers/stops';
import { getProposedLines } from './routes';
import './style.css';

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
}

main();

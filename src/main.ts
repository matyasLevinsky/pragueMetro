import { initMap } from './map';
import { applyStyleOverrides } from './map/style';
import { fetchMetroLines, fetchTramLines } from './data/overpass';
import { parseTransitLines } from './data/parser';
import { renderTransitLines } from './layers/metro';
import { getProposedLines } from './routes';
import './style.css';

async function main() {
  const map = initMap('app');
  await new Promise<void>(resolve => map.once('style.load', resolve));

  applyStyleOverrides(map);
  renderTransitLines(map, getProposedLines());

  const [metroData, tramData] = await Promise.all([
    fetchMetroLines().catch(err => { console.error('Metro load failed:', err); return null; }),
    fetchTramLines().catch(err => { console.error('Tram load failed:', err); return null; }),
  ]);

  if (tramData) renderTransitLines(map, parseTransitLines(tramData));
  if (metroData) renderTransitLines(map, parseTransitLines(metroData));
}

main();

// Run with: node scripts/download-transit-data.mjs
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

function stitchRing(ways) {
  const remaining = ways.map(w => [...w]);
  const ring = [...remaining.shift()];
  while (remaining.length > 0) {
    const tail = ring[ring.length - 1];
    let matched = false;
    for (let i = 0; i < remaining.length; i++) {
      const w = remaining[i];
      const EPS = 1e-5;
      const headMatch = Math.abs(w[0].lat - tail.lat) < EPS && Math.abs(w[0].lon - tail.lon) < EPS;
      const tailMatch = Math.abs(w[w.length-1].lat - tail.lat) < EPS && Math.abs(w[w.length-1].lon - tail.lon) < EPS;
      if (headMatch) { ring.push(...w.slice(1)); remaining.splice(i, 1); matched = true; break; }
      if (tailMatch) { ring.push(...[...w].reverse().slice(1)); remaining.splice(i, 1); matched = true; break; }
    }
    if (!matched) throw new Error('Gap in boundary ring — cannot stitch');
  }
  return ring.map(p => [p.lon, p.lat]);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '../public/data');
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.openstreetmap.ru/api/interpreter',
];

async function query(ql) {
  for (const url of OVERPASS_MIRRORS) {
    console.log(`Querying ${url}...`);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Accept': '*/*', 'User-Agent': 'prague-metro-viz/1.0' },
        body: new URLSearchParams({ data: ql }),
      });
      if (res.ok) return res.json();
      const text = await res.text();
      console.warn(`  ${res.status} — trying next mirror`);
      if (!text.includes('busy') && !text.includes('timeout')) throw new Error(text);
    } catch (e) {
      console.warn(`  Failed: ${e.message} — trying next mirror`);
    }
  }
  throw new Error('All Overpass mirrors failed');
}

const metroData = await query(`
  [out:json][timeout:60];
  area["name"="Praha"]["admin_level"="4"]->.prague;
  relation["route"="subway"](area.prague)->.routes;
  .routes out geom;
  node(r.routes:"stop");
  out tags;
`);
writeFileSync(join(OUT_DIR, 'metro.json'), JSON.stringify(metroData));
console.log(`Saved ${metroData.elements.length} metro elements (relations + stop nodes)`);

const tramData = await query(`
  [out:json][timeout:120];
  area["name"="Praha"]["admin_level"="4"]->.prague;
  relation["route"="tram"](area.prague);
  out geom;
`);
writeFileSync(join(OUT_DIR, 'trams.json'), JSON.stringify(tramData));
console.log(`Saved ${tramData.elements.length} tram relations`);

const boundaryRaw = await query(`
  [out:json][timeout:60];
  relation(435541);
  out geom;
`);
const relation = boundaryRaw.elements[0];
const outerWays = relation.members
  .filter(m => m.type === 'way' && m.role === 'outer')
  .map(m => m.geometry);
const ring = stitchRing(outerWays);
const boundaryGeoJSON = {
  type: 'Feature',
  properties: {},
  geometry: { type: 'Polygon', coordinates: [ring] },
};
writeFileSync(join(OUT_DIR, 'prague-boundary.json'), JSON.stringify(boundaryGeoJSON));
console.log(`Saved Prague boundary (${ring.length} points)`);

console.log('Done. Run again whenever OSM data needs refreshing.');

// Run with: node scripts/download-transit-data.mjs
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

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
  relation["route"="subway"](area.prague);
  out geom;
`);
writeFileSync(join(OUT_DIR, 'metro.json'), JSON.stringify(metroData));
console.log(`Saved ${metroData.elements.length} metro relations`);

const tramData = await query(`
  [out:json][timeout:120];
  area["name"="Praha"]["admin_level"="4"]->.prague;
  relation["route"="tram"](area.prague);
  out geom;
`);
writeFileSync(join(OUT_DIR, 'trams.json'), JSON.stringify(tramData));
console.log(`Saved ${tramData.elements.length} tram relations`);

console.log('Done. Run again whenever OSM data needs refreshing.');

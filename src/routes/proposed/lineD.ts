import type { TransitLine } from '../../types';

// Official alignment: Náměstí Míru → Depo Písnice (10 stations, under construction)
// Coordinates based on official DPP alignment documents.
const stations: { name: string; pos: [number, number] }[] = [
  { name: 'Náměstí Míru',        pos: [50.07570, 14.43843] },
  { name: 'Náměstí Bratří Synků',pos: [50.06495, 14.44060] },
  { name: 'Pankrác',             pos: [50.05985, 14.43440] },
  { name: 'Olbrachtova',         pos: [50.04965, 14.43320] },
  { name: 'Nádraží Krč',         pos: [50.03980, 14.43560] },
  { name: 'Nemocnice Krč',       pos: [50.03340, 14.43885] },
  { name: 'Nové Dvory',          pos: [50.02280, 14.43965] },
  { name: 'Libuš',               pos: [50.01340, 14.44055] },
  { name: 'Písnice',             pos: [50.00560, 14.43885] },
  { name: 'Depo Písnice',        pos: [49.99880, 14.43710] },
];

// Catmull-Rom spline through the station positions.
// Phantom-duplicates the first and last point so the curve passes through all stations.
function catmullRom(pts: [number, number][], steps = 16): [number, number][] {
  const p = [pts[0], ...pts, pts[pts.length - 1]];
  const out: [number, number][] = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

export const lineD: TransitLine = {
  ref: 'D',
  name: 'Metro linka D',
  color: '#1570EF',
  mode: 'subway',
  status: 'under_construction',
  segments: [catmullRom(stations.map(s => s.pos))],
  stops: stations.map(s => ({ pos: s.pos, name: s.name })),
};

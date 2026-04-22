import type { OverpassResponse, OsmWayMember, OsmNodeMember } from './overpass';
import type { TransitLine, TransitMode } from '../types';

const METRO_COLORS: Record<string, string> = {
  A: '#00A650',
  B: '#FFD200',
  C: '#EF2323',
};

const TRAM_COLOR = '#C07000';

const ROUTE_MODE: Record<string, TransitMode> = {
  subway: 'subway',
  tram: 'tram',
};

export function parseTransitLines(data: OverpassResponse): TransitLine[] {
  const lineMap = new Map<string, TransitLine>();

  for (const relation of data.elements) {
    const routeType = relation.tags.route ?? '';
    const mode = ROUTE_MODE[routeType];
    if (!mode) continue;

    // Key by mode+ref to avoid collisions between subway "1" and tram "1"
    const ref = relation.tags.ref ?? String(relation.id);
    const key = `${mode}:${ref}`;

    if (!lineMap.has(key)) {
      lineMap.set(key, {
        ref,
        name: relation.tags.name ?? `${mode} ${ref}`,
        color: mode === 'subway' ? (METRO_COLORS[ref] ?? '#888888') : TRAM_COLOR,
        mode,
        status: 'existing',
        segments: [],
      });
    }

    const line = lineMap.get(key)!;
    for (const member of relation.members) {
      if (member.type === 'way') {
        const way = member as OsmWayMember;
        if (way.geometry?.length > 1) {
          line.segments.push(way.geometry.map(p => [p.lat, p.lon]));
        }
      }
    }
  }

  // Render trams first so metro lines draw on top
  const lines = Array.from(lineMap.values());
  lines.sort((a, b) => {
    const order: Record<TransitMode, number> = { tram: 0, light_rail: 1, light_metro: 2, subway: 3 };
    return order[a.mode] - order[b.mode];
  });
  return lines;
}

export function parseMetroStops(data: OverpassResponse): [number, number][] {
  const seen = new Set<number>();
  const stops: [number, number][] = [];
  for (const relation of data.elements) {
    if (relation.tags.route !== 'subway') continue;
    for (const member of relation.members) {
      if (member.type === 'node' && member.role === 'stop' && !seen.has(member.ref)) {
        seen.add(member.ref);
        const node = member as OsmNodeMember;
        stops.push([node.lat, node.lon]);
      }
    }
  }
  return stops;
}

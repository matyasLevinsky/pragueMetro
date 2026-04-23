import type { OverpassResponse, OsmWayMember, OsmNodeMember, OsmNodeElement } from './overpass';
import type { TransitLine, TransitMode, MetroStop } from '../types';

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

// Returns the closest point on the given multi-segment polyline to `pos`.
// Works in approximate flat-earth coordinates (lon scaled by cos(lat)).
function snapToSegments(pos: [number, number], segments: [number, number][][]): [number, number] {
  const [plat, plon] = pos;
  const cosLat = Math.cos(plat * Math.PI / 180);
  let bestDistSq = Infinity;
  let best: [number, number] = pos;

  for (const seg of segments) {
    for (let i = 0; i + 1 < seg.length; i++) {
      const [alat, alon] = seg[i];
      const [blat, blon] = seg[i + 1];
      const ax = alon * cosLat, ay = alat;
      const bx = blon * cosLat, by = blat;
      const px = plon * cosLat, py = plat;
      const dx = bx - ax, dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) continue;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
      const cx = ax + t * dx;
      const cy = ay + t * dy;
      const distSq = (px - cx) ** 2 + (py - cy) ** 2;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        best = [cy, cx / cosLat];
      }
    }
  }
  return best;
}

export function parseTransitLines(data: OverpassResponse): TransitLine[] {
  const lineMap = new Map<string, TransitLine>();

  for (const el of data.elements) {
    if (el.type !== 'relation') continue;
    const relation = el;

    const routeType = relation.tags.route ?? '';
    const mode = ROUTE_MODE[routeType];
    if (!mode) continue;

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

    // For subway, only take segments from the first direction to avoid rendering both tracks.
    // The two tracks are ~15m apart — one canonical geometry is sufficient at city scale.
    if (mode === 'subway' && line.segments.length > 0) continue;

    for (const member of relation.members) {
      if (member.type === 'way') {
        const way = member as OsmWayMember;
        if (way.geometry?.length > 1) {
          line.segments.push(way.geometry.map(p => [p.lat, p.lon]));
        }
      }
    }
  }

  const lines = Array.from(lineMap.values());
  lines.sort((a, b) => {
    const order: Record<TransitMode, number> = { tram: 0, light_rail: 1, light_metro: 2, subway: 3 };
    return order[a.mode] - order[b.mode];
  });
  return lines;
}

export function parseMetroStops(data: OverpassResponse): MetroStop[] {
  // Build name lookup from top-level node elements (returned by `out tags`)
  const nodeNames = new Map<number, string>();
  for (const el of data.elements) {
    if (el.type === 'node') {
      const n = el as OsmNodeElement;
      if (n.tags?.name) nodeNames.set(n.id, n.tags.name);
    }
  }

  // Collect dir1 segments and stops per subway line (first relation encountered per ref).
  // dir2 only needs stops for the pairing step.
  type StopEntry = { pos: [number, number]; id: number };
  const dir1 = new Map<string, { segments: [number, number][][]; stops: StopEntry[] }>();
  const dir2Stops = new Map<string, StopEntry[]>();

  for (const el of data.elements) {
    if (el.type !== 'relation' || el.tags.route !== 'subway') continue;

    const ref = el.tags.ref ?? String(el.id);
    const stops: StopEntry[] = [];

    for (const member of el.members) {
      if (member.type === 'node' && (member as OsmNodeMember).role === 'stop') {
        const n = member as OsmNodeMember;
        stops.push({ pos: [n.lat, n.lon], id: n.ref });
      }
    }

    if (!dir1.has(ref)) {
      const segments: [number, number][][] = [];
      for (const member of el.members) {
        if (member.type === 'way') {
          const way = member as OsmWayMember;
          if (way.geometry?.length > 1) {
            segments.push(way.geometry.map(p => [p.lat, p.lon]));
          }
        }
      }
      dir1.set(ref, { segments, stops });
    } else {
      dir2Stops.set(ref, stops);
    }
  }

  const merged: MetroStop[] = [];

  for (const [ref, { segments, stops: stops1 }] of dir1) {
    const stops2 = dir2Stops.get(ref);

    if (!stops2) {
      for (const s of stops1) {
        merged.push({ pos: snapToSegments(s.pos, segments), name: nodeNames.get(s.id) ?? '' });
      }
      continue;
    }

    // Pair stop[i] from dir1 with stop[n-1-i] from dir2 (they run in opposite order).
    // Compute midpoint, then snap it onto the rendered dir1 line geometry.
    const n = Math.min(stops1.length, stops2.length);
    for (let i = 0; i < n; i++) {
      const s1 = stops1[i];
      const s2 = stops2[stops2.length - 1 - i];
      const mid: [number, number] = [(s1.pos[0] + s2.pos[0]) / 2, (s1.pos[1] + s2.pos[1]) / 2];
      const name = nodeNames.get(s1.id) ?? nodeNames.get(s2.id) ?? '';
      merged.push({ pos: snapToSegments(mid, segments), name });
    }
  }

  return merged;
}

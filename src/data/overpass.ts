export interface OsmNodeMember {
  type: 'node';
  ref: number;
  role: string;
  lat: number;
  lon: number;
}

export interface OsmWayMember {
  type: 'way';
  ref: number;
  role: string;
  geometry: { lat: number; lon: number }[];
}

export interface OsmRelation {
  type: 'relation';
  id: number;
  members: (OsmNodeMember | OsmWayMember)[];
  tags: Record<string, string>;
}

// Top-level node elements returned by `out tags` (no lat/lon, only id + tags)
export interface OsmNodeElement {
  type: 'node';
  id: number;
  tags?: Record<string, string>;
}

export interface OverpassResponse {
  elements: (OsmRelation | OsmNodeElement)[];
}

async function loadJson(path: string): Promise<OverpassResponse> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

export function fetchMetroLines(): Promise<OverpassResponse> {
  return loadJson('/data/metro.json');
}

export function fetchTramLines(): Promise<OverpassResponse> {
  return loadJson('/data/trams.json');
}

export async function fetchPragueBoundary(): Promise<[number, number][]> {
  const res = await fetch('/data/prague-boundary.json');
  if (!res.ok) throw new Error(`Boundary load failed: ${res.status}`);
  const f: { geometry: { coordinates: [number, number][][] } } = await res.json();
  return f.geometry.coordinates[0];
}

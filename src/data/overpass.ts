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

export interface OverpassResponse {
  elements: OsmRelation[];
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

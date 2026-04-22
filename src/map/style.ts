import type { Map } from 'maplibre-gl';

const MUTED_GREEN = '#D4E3C8';
const BUILDING_COLOR = '#F0C896';
const KEEP_PLACE_CLASSES = ['city', 'town', 'suburb', 'quarter', 'neighbourhood'];

// Returns true for road fill/casing layers; excludes rail, paths, pedestrian, arrows
function isRoadLine(id: string): boolean {
  return !id.includes('rail') && !id.includes('hatching') &&
         !id.includes('path') && !id.includes('pedestrian') &&
         !id.includes('arrow') && !id.includes('area');
}

export function applyStyleOverrides(map: Map): void {
  // White halo inserted just below boundary_3 so the dark city line pops on any background.
  // admin_level=3 = Praha as EU cohesion region (relation 435541) — the outer city boundary.
  map.addLayer({
    id: 'prague-city-boundary-halo',
    type: 'line',
    source: 'openmaptiles',
    'source-layer': 'boundary',
    filter: ['all', ['==', ['get', 'admin_level'], 3], ['!=', ['get', 'maritime'], 1]],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': '#FFFFFF',
      'line-width': ['interpolate', ['linear'], ['zoom'], 5, 6, 10, 10, 14, 14],
      'line-opacity': 0.55,
    },
  }, 'boundary_3');

  // Borough boundaries — below the outside mask, so they only show inside Prague.
  map.addLayer({
    id: 'prague-districts',
    type: 'line',
    source: 'openmaptiles',
    'source-layer': 'boundary',
    minzoom: 9,
    filter: ['all', ['in', ['get', 'admin_level'], ['literal', [5, 6]]], ['!=', ['get', 'maritime'], 1]],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#111111', 'line-width': 2, 'line-opacity': 0.8 },
  });

  for (const layer of map.getStyle().layers) {
    const sl = (layer as { 'source-layer'?: string })['source-layer'];
    const filterStr = JSON.stringify((layer as { filter?: unknown }).filter ?? []);

    // Unify all greenery to one muted grey-green
    if ((sl === 'landcover' || sl === 'landuse') && layer.type === 'fill') {
      map.setPaintProperty(layer.id, 'fill-color', MUTED_GREEN);
      map.setPaintProperty(layer.id, 'fill-opacity', 0.5);
    }

    // Suppress railway lines to a faint ghost
    if (sl === 'transportation' && layer.type === 'line' && filterStr.includes('rail')) {
      map.setPaintProperty(layer.id, 'line-opacity', 0.12);
    }

    // Surface roads (road_* and bridge_*): white fill, light grey casing
    if (sl === 'transportation' && layer.type === 'line' && isRoadLine(layer.id)) {
      const isSurface = layer.id.startsWith('road_') || layer.id.startsWith('bridge_');
      const isTunnel  = layer.id.startsWith('tunnel_');
      const isCasing  = layer.id.endsWith('_casing');

      if (isSurface || isTunnel) {
        map.setPaintProperty(layer.id, 'line-color', isCasing ? '#C8C8C8' : '#FFFFFF');
        if (isTunnel) {
          map.setPaintProperty(layer.id, 'line-opacity', 0.7);
        }
      }
    }

    // Hide all road/route name labels
    if (sl === 'transportation_name') {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }

    // Flatten buildings: hide 3D extrusions, recolor + extend 2D fill to all zoom levels
    if (sl === 'building') {
      if (layer.type === 'fill-extrusion') {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      } else if (layer.type === 'fill') {
        map.setPaintProperty(layer.id, 'fill-color', BUILDING_COLOR);
        map.setPaintProperty(layer.id, 'fill-outline-color', '#D4A870');
        map.setLayerZoomRange(layer.id, 13, 24);
      }
    }

    // Recolor residential landuse (low-zoom stand-in for buildings) — same color as
    // building fill, extended to overlap so the zoom-out transition is seamless
    if (layer.id === 'landuse_residential') {
      map.setPaintProperty(layer.id, 'fill-color', BUILDING_COLOR);
      map.setPaintProperty(layer.id, 'fill-opacity', 0.5);
      map.setLayerZoomRange(layer.id, 0, 14);
    }

    // Repurpose boundary_3 as the Prague city outline:
    // narrow to admin_level=3 (Praha as EU cohesion region), make it bold and solid
    if (layer.id === 'boundary_3') {
      map.setFilter(layer.id, ['all',
        ['==', ['get', 'admin_level'], 3],
        ['!=', ['get', 'maritime'], 1],
      ]);
      map.setPaintProperty(layer.id, 'line-color', '#111111');
      map.setPaintProperty(layer.id, 'line-width', [
        'interpolate', ['linear'], ['zoom'], 5, 1.5, 8, 2.5, 12, 4, 15, 5,
      ]);
      map.setPaintProperty(layer.id, 'line-dasharray', [1, 0]);
      map.setPaintProperty(layer.id, 'line-opacity', 0.9);
    }

    // Hide granular place labels; keep city/town/suburb/quarter/neighbourhood
    if (sl === 'place' && layer.type === 'symbol') {
      if (!KEEP_PLACE_CLASSES.some(c => filterStr.includes(c))) {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      }
    }
  }
}

const OUTSIDE_FILL = '#F2EFEA';

export function applyBoundaryMask(map: Map, ring: [number, number][]): void {
  const world: [number, number][] = [[-180,-90],[180,-90],[180,90],[-180,90],[-180,-90]];
  map.addSource('prague-mask', {
    type: 'geojson',
    data: {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [world, ring] },
    },
  });

  map.addLayer({
    id: 'prague-mask-fill',
    type: 'fill',
    source: 'prague-mask',
    paint: { 'fill-color': OUTSIDE_FILL, 'fill-opacity': 1 },
  });

  map.addLayer({
    id: 'prague-outer-boundary-top',
    type: 'line',
    source: 'openmaptiles',
    'source-layer': 'boundary',
    filter: ['all', ['==', ['get', 'admin_level'], 3], ['!=', ['get', 'maritime'], 1]],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': '#111111',
      'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.5, 8, 2.5, 12, 4, 15, 5],
      'line-opacity': 0.9,
    },
  });

}

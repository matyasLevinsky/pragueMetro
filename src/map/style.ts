import type { Map } from 'maplibre-gl';

const DARK_GREEN     = '#364F3A';
const BUILDING_COLOR = '#B07858';
const BUILDING_OUTLINE = '#C8A888';
const ROAD_FILL      = '#5E5448';
const KEEP_PLACE_CLASSES = ['city', 'town', 'suburb', 'quarter', 'neighbourhood'];

function isRoadLine(id: string): boolean {
  return !id.includes('rail') && !id.includes('hatching') &&
         !id.includes('path') && !id.includes('pedestrian') &&
         !id.includes('arrow') && !id.includes('area');
}

export function applyStyleOverrides(map: Map): void {
  // Borough boundaries — below the outside mask, visible only inside Prague.
  map.addLayer({
    id: 'prague-districts',
    type: 'line',
    source: 'openmaptiles',
    'source-layer': 'boundary',
    minzoom: 9,
    filter: ['all', ['in', ['get', 'admin_level'], ['literal', [5, 6]]], ['!=', ['get', 'maritime'], 1]],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#FFFFFF', 'line-width': 1.5, 'line-opacity': 0.55 },
  });

  for (const layer of map.getStyle().layers) {
    const sl = (layer as { 'source-layer'?: string })['source-layer'];
    const filterStr = JSON.stringify((layer as { filter?: unknown }).filter ?? []);

    // Map background → dark cold grey (unbuilt areas)
    if (layer.id === 'background') {
      map.setPaintProperty(layer.id, 'background-color', '#4E5A64');
    }

    // All greenery → dark forest green, no outline
    if ((sl === 'landcover' || sl === 'landuse' || sl === 'park') && layer.type === 'fill') {
      map.setPaintProperty(layer.id, 'fill-color', DARK_GREEN);
      map.setPaintProperty(layer.id, 'fill-opacity', 0.85);
      try { map.setPaintProperty(layer.id, 'fill-outline-color', DARK_GREEN); } catch (_) {}
    }

    // Hide any remaining greenery border lines
    if ((sl === 'landcover' || sl === 'landuse' || sl === 'park') && layer.type === 'line') {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }

    // Hide any other line layers not explicitly handled (catches stray park outlines etc.)
    if (layer.type === 'line' && !sl && layer.id.match(/park|garden|nature|leisure|green/i)) {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }

    // Water → dark steel blue
    if (sl === 'water' && layer.type === 'fill') {
      map.setPaintProperty(layer.id, 'fill-color', '#3A5068');
    }
    if (sl === 'water' && layer.type === 'line') {
      map.setPaintProperty(layer.id, 'line-color', '#3A5068');
    }
    if (sl === 'waterway' && layer.type === 'line') {
      map.setPaintProperty(layer.id, 'line-color', '#3A5068');
    }

    // Footpaths → dashed light grey
    if (sl === 'transportation' && layer.type === 'line' &&
        (layer.id.includes('path') || layer.id.includes('pedestrian'))) {
      map.setPaintProperty(layer.id, 'line-color', '#7A7A7A');
      map.setPaintProperty(layer.id, 'line-dasharray', [2, 2]);
    }

    // Pedestrian zone fills → dim, low opacity
    if (sl === 'transportation' && layer.type === 'fill' && layer.id.includes('pedestrian')) {
      map.setPaintProperty(layer.id, 'fill-color', '#5A5A5A');
      map.setPaintProperty(layer.id, 'fill-opacity', 0.25);
    }

    // Suppress railway lines to a faint ghost
    if (sl === 'transportation' && layer.type === 'line' && filterStr.includes('rail')) {
      map.setPaintProperty(layer.id, 'line-opacity', 0.1);
    }

    // Roads → near-black fill, darker casing
    if (sl === 'transportation' && layer.type === 'line' && isRoadLine(layer.id)) {
      const isSurface = layer.id.startsWith('road_') || layer.id.startsWith('bridge_');
      const isTunnel  = layer.id.startsWith('tunnel_');
      const isCasing  = layer.id.endsWith('_casing');

      if (isSurface || isTunnel) {
        if (isCasing) {
          map.setLayoutProperty(layer.id, 'visibility', 'none');
        } else {
          map.setPaintProperty(layer.id, 'line-color', ROAD_FILL);
          if (isTunnel) map.setPaintProperty(layer.id, 'line-opacity', 0.5);
        }
      }
    }

    // Hide all POI icons — commercial, parking, gas, parcel boxes, shops, etc.
    // Selective transit/tourist/cyclist POIs are re-added below via custom layers.
    if (sl === 'poi') {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }

    // Hide road name labels
    if (sl === 'transportation_name') {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }

    // Buildings: hide 3D extrusions, recolor 2D fill
    if (sl === 'building') {
      if (layer.type === 'fill-extrusion') {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      } else if (layer.type === 'fill') {
        map.setPaintProperty(layer.id, 'fill-color', BUILDING_COLOR);
        map.setPaintProperty(layer.id, 'fill-outline-color', BUILDING_OUTLINE);
        map.setLayerZoomRange(layer.id, 13, 24);
      }
    }

    // Residential landuse (low-zoom building stand-in)
    if (layer.id === 'landuse_residential') {
      map.setPaintProperty(layer.id, 'fill-color', BUILDING_COLOR);
      map.setPaintProperty(layer.id, 'fill-opacity', 0.65);
      map.setLayerZoomRange(layer.id, 0, 14);
    }

    // City boundary → white
    if (layer.id === 'boundary_3') {
      map.setFilter(layer.id, ['all',
        ['==', ['get', 'admin_level'], 3],
        ['!=', ['get', 'maritime'], 1],
      ]);
      map.setPaintProperty(layer.id, 'line-color', '#FFFFFF');
      map.setPaintProperty(layer.id, 'line-width', [
        'interpolate', ['linear'], ['zoom'], 5, 1.5, 8, 2.5, 12, 3.5, 15, 5,
      ]);
      map.setPaintProperty(layer.id, 'line-dasharray', [1, 0]);
      map.setPaintProperty(layer.id, 'line-opacity', 0.9);
    }

    // All text labels → off-white with dark halo
    if (layer.type === 'symbol') {
      try {
        map.setPaintProperty(layer.id, 'text-color', '#F5F5F5');
        map.setPaintProperty(layer.id, 'text-halo-color', 'rgba(20, 20, 28, 0.85)');
        map.setPaintProperty(layer.id, 'text-halo-width', 1.5);
      } catch (_) { /* layer may not have text paint props */ }
    }

    // Hide granular place labels; keep city/town/suburb/quarter/neighbourhood
    if (sl === 'place' && layer.type === 'symbol') {
      if (!KEEP_PLACE_CLASSES.some(c => filterStr.includes(c))) {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      }
    }
  }

  // Re-add only transit + tourist + cyclist-relevant POIs.
  // Everything else (shops, parking, fuel, post boxes, offices…) stays hidden.
  const GOOD_POI_CLASSES: string[] = [
    // Transit access points
    'bus', 'railway', 'aerialway', 'entrance',
    // Cultural & tourist
    'attraction', 'art_gallery', 'castle', 'zoo', 'information',
    // Outdoor / active
    'park', 'bicycle',
  ];

  map.addLayer({
    id: 'poi-selective-circles',
    type: 'circle',
    source: 'openmaptiles',
    'source-layer': 'poi',
    minzoom: 14,
    filter: ['in', ['get', 'class'], ['literal', GOOD_POI_CLASSES]],
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 3, 17, 5],
      'circle-color': [
        'match', ['get', 'class'],
        ['bus', 'railway', 'aerialway', 'entrance'], '#4A90D9',
        ['attraction', 'art_gallery', 'castle', 'zoo', 'information'], '#D4A843',
        '#6B9E6B',
      ],
      'circle-stroke-width': 1,
      'circle-stroke-color': 'rgba(0,0,0,0.6)',
      'circle-opacity': 0.9,
    },
  });

  map.addLayer({
    id: 'poi-selective-labels',
    type: 'symbol',
    source: 'openmaptiles',
    'source-layer': 'poi',
    minzoom: 15,
    filter: ['in', ['get', 'class'], ['literal', GOOD_POI_CLASSES]],
    layout: {
      'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
      'text-size': ['interpolate', ['linear'], ['zoom'], 15, 10, 17, 12],
      'text-anchor': 'top',
      'text-offset': [0, 0.8],
      'text-font': ['Noto Sans Regular', 'Open Sans Regular'],
      'text-max-width': 8,
      'text-optional': true,
    },
    paint: {
      'text-color': '#F5F5F5',
      'text-halo-color': 'rgba(20, 20, 28, 0.85)',
      'text-halo-width': 1.5,
    },
  });
}

// Outside-city mask — dark cold grey, slightly darker than the unbuilt background
const OUTSIDE_FILL = '#38424A';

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

  // City boundary redrawn on top of the mask — white
  map.addLayer({
    id: 'prague-outer-boundary-top',
    type: 'line',
    source: 'openmaptiles',
    'source-layer': 'boundary',
    filter: ['all', ['==', ['get', 'admin_level'], 3], ['!=', ['get', 'maritime'], 1]],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': '#FFFFFF',
      'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.5, 8, 2.5, 12, 3.5, 15, 5],
      'line-opacity': 0.9,
    },
  });
}

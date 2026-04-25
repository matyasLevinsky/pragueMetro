import type { Map } from 'maplibre-gl';
import type { MetroStop } from '../types';

// Approximate meters-per-pixel at Prague's latitude (~50°N) per zoom level:
// meters/px ≈ 100,637 / 2^zoom
// Target catchment radius: ~1 km real-world
// px = 1000 / (100637 / 2^zoom) = 1000 * 2^zoom / 100637
// zoom 9 → ~5 px | zoom 11 → ~21 px | zoom 13 → ~81 px | zoom 15 → ~325 px
const RADIUS_RAMP = ['interpolate', ['linear'], ['zoom'],
  9, 15,    // ~150% of exact 1 km so blobs are visible at city scale
  12, 60,
  15, 320,
] as unknown as maplibregl.ExpressionSpecification;

// Warm amber-to-orange ramp: transparent → gold → deep amber
// Intentionally avoids green (Line A), pure yellow (Line B), red (Line C), blue (Line D).
const COLOR_RAMP = ['interpolate', ['linear'], ['heatmap-density'],
  0,    'rgba(0,0,0,0)',
  0.1,  'rgba(255,215,0,0.08)',
  0.25, 'rgba(255,185,30,0.22)',
  0.45, 'rgba(255,145,0,0.40)',
  0.65, 'rgba(240,95,0,0.55)',
  0.85, 'rgba(220,55,0,0.65)',
  1,    'rgba(195,20,0,0.72)',
] as unknown as maplibregl.ExpressionSpecification;

export function renderLandValueLayer(map: Map, stops: MetroStop[]): string[] {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: stops.map(({ pos: [lat, lon] }) => ({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [lon, lat] },
    })),
  };

  map.addSource('land-value-source', { type: 'geojson', data });

  // Insert below the metro stops so stations and labels remain on top
  const beforeLayer = map.getLayer('metro-stops') ? 'metro-stops' : undefined;

  map.addLayer(
    {
      id: 'land-value-heatmap',
      type: 'heatmap',
      source: 'land-value-source',
      paint: {
        'heatmap-weight': 1,
        // Intensity scales up slightly with zoom so the halo stays visible at detail
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 7, 0.6, 15, 1.8],
        'heatmap-radius': RADIUS_RAMP,
        'heatmap-color': COLOR_RAMP,
        'heatmap-opacity': 0.75,
      },
    } as maplibregl.HeatmapLayerSpecification,
    beforeLayer,
  );

  return ['land-value-heatmap'];
}

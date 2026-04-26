import maplibregl from 'maplibre-gl';
import type { MetroStop } from '../types';

export const LAND_VALUE_LAYER_IDS = ['land-value-heatmap'];

// Heatmap radius approximates the ~800 m land-value catchment area of each station.
// Values are pixel radii at given zoom levels, calibrated for Prague (~50 °N latitude).
const RADIUS_STOPS: [number, number][] = [
  [9,  8],
  [11, 28],
  [13, 95],
  [15, 360],
];

export function renderLandValueLayer(map: maplibregl.Map, stops: MetroStop[]): void {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: stops.map(({ pos: [lat, lon] }) => ({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [lon, lat] },
    })),
  };

  if (map.getSource('land-value-source')) {
    (map.getSource('land-value-source') as maplibregl.GeoJSONSource).setData(data);
    return;
  }

  map.addSource('land-value-source', { type: 'geojson', data });

  map.addLayer({
    id: 'land-value-heatmap',
    type: 'heatmap',
    source: 'land-value-source',
    layout: { visibility: 'none' },
    paint: {
      'heatmap-weight': 1,
      'heatmap-intensity': [
        'interpolate', ['linear'], ['zoom'],
        9, 0.3,
        13, 1.0,
        16, 2.2,
      ],
      'heatmap-radius': [
        'interpolate', ['linear'], ['zoom'],
        ...RADIUS_STOPS.flat(),
      ],
      // Colour gradient represents increasing land-value premium near stations:
      // transparent (baseline) → gold → orange → deep red (highest premium)
      'heatmap-color': [
        'interpolate', ['linear'], ['heatmap-density'],
        0,    'rgba(0,0,0,0)',
        0.15, 'rgba(253,231,76,0.2)',
        0.35, 'rgba(253,180,40,0.4)',
        0.55, 'rgba(240,110,20,0.55)',
        0.75, 'rgba(215,48,20,0.65)',
        1.0,  'rgba(165,10,10,0.75)',
      ],
      'heatmap-opacity': 0.88,
    },
  });
}

import maplibregl from 'maplibre-gl';
import type { MetroStop } from '../types';

// Visualises how proximity to metro stations multiplies surrounding property values.
// Uses a heatmap: ~800 m walk-shed per station, amber/gold palette on the dark base map.
export function renderLandValueLayer(
  map: maplibregl.Map,
  stops: MetroStop[],
  beforeId?: string,
): void {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: stops.map(({ pos: [lat, lon] }) => ({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [lon, lat] },
    })),
  };

  if (map.getSource('land-value-stops')) {
    (map.getSource('land-value-stops') as maplibregl.GeoJSONSource).setData(data);
    return;
  }

  map.addSource('land-value-stops', { type: 'geojson', data });

  // Pixel radii approximate an 800 m walk-shed at each zoom level for Prague (~50 °N).
  map.addLayer(
    {
      id: 'land-value-heatmap',
      type: 'heatmap',
      source: 'land-value-stops',
      paint: {
        'heatmap-radius': [
          'interpolate', ['linear'], ['zoom'],
          8,  6,
          10, 18,
          12, 50,
          14, 140,
          16, 340,
        ],
        'heatmap-intensity': [
          'interpolate', ['linear'], ['zoom'],
          8, 0.35,
          10, 0.6,
          12, 0.9,
          14, 1.2,
        ],
        'heatmap-weight': 1,
        // Amber/gold scale: transparent → warm gold → deep amber.
        // Higher density (overlapping stations) → deeper colour → higher multiplier.
        'heatmap-color': [
          'interpolate', ['linear'], ['heatmap-density'],
          0,   'rgba(0, 0, 0, 0)',
          0.15, 'rgba(255, 210, 60, 0.05)',
          0.35, 'rgba(255, 190, 20, 0.22)',
          0.55, 'rgba(255, 165, 0, 0.42)',
          0.75, 'rgba(255, 135, 0, 0.58)',
          1.0,  'rgba(255, 100, 0, 0.72)',
        ],
        'heatmap-opacity': 0.88,
      },
    },
    beforeId,
  );
}

import maplibregl from 'maplibre-gl';
import type { MetroStop } from '../types';

export function renderMetroStops(map: maplibregl.Map, stops: MetroStop[]): void {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: stops.map(({ pos: [lat, lon], name }) => ({
      type: 'Feature',
      properties: { name },
      geometry: { type: 'Point', coordinates: [lon, lat] },
    })),
  };

  if (map.getSource('metro-stops')) {
    (map.getSource('metro-stops') as maplibregl.GeoJSONSource).setData(data);
    return;
  }

  map.addSource('metro-stops', { type: 'geojson', data });

  map.addLayer({
    id: 'metro-stops',
    type: 'circle',
    source: 'metro-stops',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 2, 12, 4, 15, 6],
      'circle-color': '#FFFFFF',
      'circle-stroke-color': '#000000',
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 12, 1.5, 15, 2],
    },
  });

  map.addLayer({
    id: 'metro-stop-labels',
    type: 'symbol',
    source: 'metro-stops',
    minzoom: 12,
    layout: {
      'text-field': ['get', 'name'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10, 15, 13],
      'text-anchor': 'top',
      'text-offset': [0, 0.9],
      'text-font': ['Noto Sans Regular', 'Open Sans Regular'],
      'text-max-width': 8,
    },
    paint: {
      'text-color': '#F5F5F5',
      'text-halo-color': 'rgba(20, 20, 28, 0.85)',
      'text-halo-width': 1.5,
    },
  });
}

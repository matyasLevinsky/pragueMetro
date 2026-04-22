import maplibregl from 'maplibre-gl';

export function renderMetroStops(map: maplibregl.Map, stops: [number, number][]): void {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: stops.map(([lat, lon]) => ({
      type: 'Feature',
      properties: {},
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
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 12, 3, 15, 5],
      'circle-color': '#FFFFFF',
      'circle-stroke-color': '#000000',
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 12, 1, 15, 2],
    },
  });
}

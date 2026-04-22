import maplibregl from 'maplibre-gl';
import type { TransitLine } from '../types';

export function renderTransitLines(map: maplibregl.Map, lines: TransitLine[]): void {
  for (const line of lines) {
    const isTram = line.mode === 'tram' || line.mode === 'light_rail';
    const sourceId = `transit-${line.mode}-${line.ref}`;
    const layerId = `transit-layer-${line.mode}-${line.ref}`;

    // Flip [lat,lon] → [lon,lat] for GeoJSON
    const coordinates = line.segments.map(seg =>
      seg.map(([lat, lon]) => [lon, lat] as [number, number])
    );

    const data: GeoJSON.Feature = {
      type: 'Feature',
      properties: { ref: line.ref, name: line.name },
      geometry: { type: 'MultiLineString', coordinates },
    };

    if (map.getSource(sourceId)) {
      (map.getSource(sourceId) as maplibregl.GeoJSONSource).setData(data);
      continue;
    }

    map.addSource(sourceId, { type: 'geojson', data });
    map.addLayer({
      id: layerId,
      type: 'line',
      source: sourceId,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': line.color,
        'line-width': isTram ? 2.5 : 5,
        'line-opacity': isTram ? 0.7 : 0.9,
        ...(line.status !== 'existing' ? { 'line-dasharray': [2, 1.4] } : {}),
      },
    });
  }
}

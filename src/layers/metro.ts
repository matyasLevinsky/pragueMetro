import maplibregl from 'maplibre-gl';
import type { TransitLine } from '../types';

function lightenColor(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.round(r + (255 - r) * amount);
  const lg = Math.round(g + (255 - g) * amount);
  const lb = Math.round(b + (255 - b) * amount);
  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

export function renderTransitLines(map: maplibregl.Map, lines: TransitLine[]): void {
  for (const line of lines) {
    const isTram = line.mode === 'tram' || line.mode === 'light_rail';
    const isProposed = line.status !== 'existing';
    const sourceId = `transit-${line.mode}-${line.ref}`;
    const layerId = `transit-layer-${line.mode}-${line.ref}`;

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

    if (isProposed) {
      // Alternating-color dash: solid light base + dark dashes on top
      map.addLayer({
        id: `${layerId}-bg`,
        type: 'line',
        source: sourceId,
        layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: {
          'line-color': lightenColor(line.color, 0.5),
          'line-width': isTram ? 2.5 : 7,
          'line-opacity': 0.9,
        },
      });
      map.addLayer({
        id: layerId,
        type: 'line',
        source: sourceId,
        layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: {
          'line-color': line.color,
          'line-width': isTram ? 2.5 : 7,
          'line-opacity': 0.9,
          'line-dasharray': [3, 3],
        },
      });
    } else {
      // Existing line: light outline underneath + solid colored line on top
      if (!isTram) {
        map.addLayer({
          id: `${layerId}-outline`,
          type: 'line',
          source: sourceId,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': lightenColor(line.color, 0.5),
            'line-width': 9,
            'line-opacity': 0.9,
          },
        });
      }
      map.addLayer({
        id: layerId,
        type: 'line',
        source: sourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': line.color,
          'line-width': isTram ? 2.5 : 7,
          'line-opacity': isTram ? 0.7 : 0.9,
        },
      });
    }
  }
}

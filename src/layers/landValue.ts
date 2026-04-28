import maplibregl from 'maplibre-gl';
import type { MetroStop } from '../types';

export interface WeightedStop extends MetroStop {
  /** 0–1: existing line = 1.0, under construction = 0.65 */
  weight: number;
}

const SOURCE_ID = 'land-value-stops';
const LAYER_ID  = 'land-value-heat';

/**
 * Renders a heatmap showing how proximity to metro stations influences land value.
 * Warm amber near stations fades to transparent beyond ~1.5 km walking distance.
 * Returns the layer ID so it can be wired into the layer-controls toggle.
 */
export function renderLandValueLayer(map: maplibregl.Map, stops: WeightedStop[]): string[] {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: stops.map(({ pos: [lat, lon], name, weight }) => ({
      type: 'Feature',
      properties: { name, weight },
      geometry: { type: 'Point', coordinates: [lon, lat] },
    })),
  };

  if (map.getSource(SOURCE_ID)) {
    (map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource).setData(data);
    return [LAYER_ID];
  }

  map.addSource(SOURCE_ID, { type: 'geojson', data });

  // Insert heatmap before metro stop circles so station markers stay on top
  const beforeId = map.getLayer('metro-stops') ? 'metro-stops' : undefined;

  map.addLayer(
    {
      id: LAYER_ID,
      type: 'heatmap',
      source: SOURCE_ID,
      paint: {
        // Established lines contribute full weight; under-construction lines partial
        'heatmap-weight': ['interpolate', ['linear'], ['get', 'weight'], 0, 0, 1, 1],

        // Slightly sharper at higher zoom levels
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 14, 1.2],

        // Transparent far from stations → warm amber → bright gold near stations.
        // Gold chosen deliberately different from Line B yellow (#FFD200) to avoid
        // confusion while remaining in the "value / premium" visual vocabulary.
        'heatmap-color': [
          'interpolate', ['linear'], ['heatmap-density'],
          0,    'rgba(0,0,0,0)',
          0.15, 'rgba(60,30,0,0.08)',
          0.35, 'rgba(160,90,0,0.28)',
          0.55, 'rgba(210,140,0,0.48)',
          0.75, 'rgba(240,175,20,0.62)',
          1.0,  'rgba(255,215,50,0.78)',
        ],

        // Radius sized so the warm zone roughly covers the ~1 km walking catchment.
        // At zoom 12, ~25 m/px → radius 45 px ≈ 1.1 km.
        'heatmap-radius': [
          'interpolate', ['linear'], ['zoom'],
          10, 25,
          12, 45,
          14, 85,
          16, 150,
        ],

        // Fade slightly at street level so base-map detail stays readable
        'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.9, 16, 0.65],
      },
    },
    beforeId,
  );

  // Off by default — analytical overlay users enable from layer controls
  map.setLayoutProperty(LAYER_ID, 'visibility', 'none');

  return [LAYER_ID];
}

import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export function initMap(containerId: string): maplibregl.Map {
  return new maplibregl.Map({
    container: containerId,
    style: 'https://tiles.openfreemap.org/styles/liberty',
    center: [14.4378, 50.0755], // [lon, lat]
    zoom: 12,
  });
}

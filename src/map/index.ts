import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Staroměstské náměstí — the visual and geographic anchor of Prague's old town
export const PRAGUE_CENTER: [number, number] = [14.4210, 50.0874];

export function initMap(containerId: string): maplibregl.Map {
  return new maplibregl.Map({
    container: containerId,
    style: 'https://tiles.openfreemap.org/styles/liberty',
    center: PRAGUE_CENTER,
    zoom: 12,
    minZoom: 10,
  });
}

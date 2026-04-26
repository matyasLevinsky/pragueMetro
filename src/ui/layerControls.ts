import type { Map } from 'maplibre-gl';

export interface LayerGroup {
  id: string;
  label: string;
  /** CSS background value for the color swatch (hex, gradient, etc.) */
  color?: string;
  layerIds: string[];
}

export function createLayerControls(map: Map, groups: LayerGroup[]): void {
  const visible = groups.filter(g => g.layerIds.length > 0);
  if (visible.length === 0) return;

  const panel = document.createElement('div');
  panel.className = 'layer-controls';

  const title = document.createElement('div');
  title.className = 'layer-controls-title';
  title.textContent = 'Vrstvy';
  panel.appendChild(title);

  for (const group of visible) {
    const row = document.createElement('label');
    row.className = 'layer-toggle-row';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'layer-toggle-checkbox';
    // Reflect actual initial visibility of the first layer in the group
    const firstId = group.layerIds[0];
    checkbox.checked = firstId ? map.getLayoutProperty(firstId, 'visibility') !== 'none' : true;
    checkbox.addEventListener('change', () => {
      const visibility = checkbox.checked ? 'visible' : 'none';
      for (const layerId of group.layerIds) {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, 'visibility', visibility);
        }
      }
    });

    const swatch = document.createElement('span');
    swatch.className = 'layer-color-swatch';
    if (group.color) {
      swatch.style.background = group.color;
    } else {
      swatch.style.visibility = 'hidden';
    }

    const labelEl = document.createElement('span');
    labelEl.className = 'layer-toggle-label';
    labelEl.textContent = group.label;

    row.appendChild(checkbox);
    row.appendChild(swatch);
    row.appendChild(labelEl);
    panel.appendChild(row);
  }

  document.getElementById('app')?.appendChild(panel);
}

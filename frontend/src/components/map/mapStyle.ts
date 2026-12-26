import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import type { TileLayer } from '../../services/api';
import { tileUrlTemplate } from '../../services/api';

export type LayerId = TileLayer;

export const LAYER_IDS: LayerId[] = ['aoi', 'rivers', 'roads', 'pressure_features', 'biodiversity'];

export const INITIAL_LAYERS: LayerId[] = ['aoi', 'rivers'];

export const COLORBLIND_RAMPS = {
  vegetationDiverging: ['#d8b365', '#f5f5f5', '#1b7837'],
  riskSequential: ['#4575b4', '#fee090', '#d73027'],
};

export interface LayerMeta {
  label: string;
  zoomHint: string;
  swatchClass: string;
}

export const LAYER_META: Record<LayerId, LayerMeta> = {
  aoi: { label: 'Batas AOI', zoomHint: 'z0–16', swatchClass: 'bg-forest-900' },
  rivers: { label: 'Sungai & Aliran', zoomHint: 'z4–16', swatchClass: 'bg-water-600' },
  roads: { label: 'Jalan', zoomHint: 'z10–16', swatchClass: 'bg-ink-muted' },
  pressure_features: {
    label: 'Fitur Tekanan (bangunan / aktivitas)',
    zoomHint: 'z8–16',
    swatchClass: 'bg-geothermal-600',
  },
  biodiversity: {
    label: 'Biodiversitas (titik)',
    zoomHint: 'z6–16',
    swatchClass: 'bg-forest-700',
  },
};

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function buildStyle(active: LayerId[], fuzz: boolean): StyleSpecification {
  const canvas = cssVar('--color-community-canvas');
  const forest900 = cssVar('--color-forest-900');
  const forest700 = cssVar('--color-forest-700');
  const water600 = cssVar('--color-water-600');
  const geo600 = cssVar('--color-geothermal-600');
  const geo700 = cssVar('--color-geothermal-700');
  const textMuted = cssVar('--color-community-text-muted');

  const sources: StyleSpecification['sources'] = {};
  const layers: LayerSpecification[] = [];

  const addVectorSource = (id: LayerId): void => {
    sources[id] = {
      type: 'vector',
      tiles: [tileUrlTemplate(id, fuzz)],
      minzoom: 0,
      maxzoom: 14,
    };
  };

  // MapLibre clustering only works on GeoJSON sources, so MVT points are drawn
  // with zoom-scaled radii; server-side aggregation is a later phase.
  const addPointLayer = (
    id: LayerId,
    color: string,
    stroke: string,
    minzoom: number,
  ): void => {
    layers.push({
      id: `${id}-points`,
      type: 'circle',
      source: id,
      'source-layer': id,
      minzoom,
      maxzoom: 16,
      paint: {
        'circle-color': color,
        'circle-radius': ['interpolate', ['linear'], ['zoom'], minzoom, 2.5, 12, 5, 16, 7],
        'circle-opacity': 0.85,
        'circle-stroke-width': 1,
        'circle-stroke-color': stroke,
      },
    });
  };

  if (active.includes('aoi')) {
    addVectorSource('aoi');
    layers.push({
      id: 'aoi-fill',
      type: 'fill',
      source: 'aoi',
      'source-layer': 'aoi',
      minzoom: 0,
      maxzoom: 16,
      paint: { 'fill-color': forest700, 'fill-opacity': 0.08 },
    });
    layers.push({
      id: 'aoi-line',
      type: 'line',
      source: 'aoi',
      'source-layer': 'aoi',
      minzoom: 0,
      maxzoom: 16,
      paint: { 'line-color': forest900, 'line-width': 1.5 },
    });
  }

  if (active.includes('rivers')) {
    addVectorSource('rivers');
    layers.push({
      id: 'rivers-line',
      type: 'line',
      source: 'rivers',
      'source-layer': 'rivers',
      minzoom: 4,
      maxzoom: 16,
      paint: {
        'line-color': water600,
        'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.6, 12, 2.2],
      },
    });
  }

  if (active.includes('roads')) {
    addVectorSource('roads');
    layers.push({
      id: 'roads-line',
      type: 'line',
      source: 'roads',
      'source-layer': 'roads',
      minzoom: 10,
      maxzoom: 16,
      paint: {
        'line-color': textMuted,
        'line-width': 1,
        'line-dasharray': [2, 2],
      },
    });
  }

  if (active.includes('pressure_features')) {
    addVectorSource('pressure_features');
    addPointLayer('pressure_features', geo600, geo700, 8);
  }

  if (active.includes('biodiversity')) {
    addVectorSource('biodiversity');
    addPointLayer('biodiversity', forest700, forest900, 6);
  }

  return {
    version: 8,
    name: 'Geoforest_Monitoring',
    sources,
    layers: [{ id: 'background', type: 'background', paint: { 'background-color': canvas } }, ...layers],
  };
}
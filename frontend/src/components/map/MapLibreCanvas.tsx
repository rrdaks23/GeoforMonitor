import { useEffect, useRef } from 'react';
import { AttributionControl, Map as MapLibreMap, NavigationControl, ScaleControl } from 'maplibre-gl';
import { useAppStore } from '../../store/useAppStore';
import { buildStyle } from './mapStyle';

export default function MapLibreCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const theme = useAppStore((s) => s.theme);
  const activeLayers = useAppStore((s) => s.activeLayers);
  const fuzzing = useAppStore((s) => s.fuzzing);
  const aoiId = useAppStore((s) => s.aoiId);
  const aoiItems = useAppStore((s) => s.aoiItems);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const initial = useAppStore.getState();
    // Satu instance kanvas peta untuk seluruh aplikasi; jangan pernah membuat instance kedua.
    const map = new MapLibreMap({
      container: el,
      style: buildStyle(initial.activeLayers, initial.fuzzing),
      center: [117.0, -2.5],
      zoom: 5,
      minZoom: 3,
      maxZoom: 18,
      attributionControl: false,
      // Tile fetches bypass services/api.ts, so the gate token is attached here.
      transformRequest: (url, resourceType) => {
        if (resourceType === 'Tile' && url.includes('/api/v1/tiles/')) {
          const token = useAppStore.getState().token;
          return { url, headers: token ? { Authorization: `Bearer ${token}` } : {} };
        }
        return { url };
      },
    });
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new ScaleControl({ unit: 'metric', maxWidth: 120 }), 'bottom-left');
    map.addControl(
      new AttributionControl({ compact: true, customAttribution: 'Geoforest_Monitoring' }),
      'bottom-right',
    );
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(buildStyle(activeLayers, fuzzing));
  }, [theme, activeLayers, fuzzing]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !aoiId) return;
    const item = aoiItems.find((aoi) => String(aoi.id) === aoiId);
    if (!item) return;
    map.fitBounds(
      [
        [item.bbox[0], item.bbox[1]],
        [item.bbox[2], item.bbox[3]],
      ],
      { padding: 48, duration: 300 },
    );
  }, [aoiId, aoiItems]);

  return <div ref={containerRef} className="h-full w-full" />;
}
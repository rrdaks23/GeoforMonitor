import { useRef, useState } from 'react';
import MapLibreCanvas from '../components/map/MapLibreCanvas';
import LayerSwitcher from '../components/map/LayerSwitcher';
import { useAppStore } from '../store/useAppStore';

export default function ExploreMapPage() {
  const mapPanelOpen = useAppStore((s) => s.mapPanelOpen);
  const [sheetOpen, setSheetOpen] = useState(false);
  const touchStartY = useRef<number | null>(null);

  return (
    <div className="relative flex h-full">
      <div className="relative min-w-0 flex-1">
        <MapLibreCanvas />
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="absolute bottom-10 left-3 z-10 rounded-sm border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink md:hidden"
        >
          Layer &amp; Legenda
        </button>
      </div>

      {mapPanelOpen ? (
        <aside className="no-print hidden w-map-panel shrink-0 overflow-y-auto border-l border-line bg-surface md:block">
          <LayerSwitcher />
        </aside>
      ) : null}

      {sheetOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Tutup panel layer"
            className="absolute inset-0"
            style={{ backgroundColor: 'var(--color-community-text)', opacity: 0.4 }}
            onClick={() => setSheetOpen(false)}
          />
          <div
            className="absolute inset-x-0 bottom-0 max-h-[70vh] overflow-y-auto rounded-t-md border-t border-line bg-surface"
            onTouchStart={(event) => {
              touchStartY.current = event.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(event) => {
              const start = touchStartY.current;
              const end = event.changedTouches[0]?.clientY;
              if (start !== null && end !== undefined && end - start > 60) setSheetOpen(false);
              touchStartY.current = null;
            }}
          >
            <div className="sticky top-0 flex justify-center bg-surface py-2">
              <span className="h-1 w-10 rounded-full bg-line" />
            </div>
            <LayerSwitcher />
          </div>
        </div>
      ) : null}
    </div>
  );
}
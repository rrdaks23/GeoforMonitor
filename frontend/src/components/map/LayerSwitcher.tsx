import { useAppStore } from '../../store/useAppStore';
import StatusBadge from '../common/StatusBadge';
import { LAYER_IDS, LAYER_META } from './mapStyle';

export default function LayerSwitcher() {
  const activeLayers = useAppStore((s) => s.activeLayers);
  const toggleLayer = useAppStore((s) => s.toggleLayer);
  const fuzzing = useAppStore((s) => s.fuzzing);
  const setFuzzing = useAppStore((s) => s.setFuzzing);

  return (
    <div className="space-y-5 p-4">
      <section>
        <h3 className="font-display text-sm font-semibold text-forest-700">Layer Vektor (MVT)</h3>
        <p className="mt-1 text-xs text-ink-muted">
          Tile vektor PostGIS ST_AsMVT dengan minzoom/maxzoom ketat. Hanya 2 layer aktif saat muat
          awal.
        </p>
        <ul className="mt-3 space-y-2">
          {LAYER_IDS.map((id) => (
            <li key={id}>
              <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={activeLayers.includes(id)}
                  onChange={() => toggleLayer(id)}
                  className="mt-0.5 h-4 w-4 accent-[color:var(--color-forest-700)]"
                />
                <span>
                  <span className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-sm ${LAYER_META[id].swatchClass}`} />
                    {LAYER_META[id].label}
                  </span>
                  <span className="block font-mono text-[11px] text-ink-muted">
                    {LAYER_META[id].zoomHint}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line pt-4">
        <label className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium text-ink">
          <span>Spatial Fuzzing</span>
          <input
            type="checkbox"
            checked={fuzzing}
            onChange={(event) => setFuzzing(event.target.checked)}
            className="h-4 w-4 accent-[color:var(--color-water-700)]"
          />
        </label>
        {fuzzing ? (
          <div className="mt-2">
            <StatusBadge kind="fuzzing" />
          </div>
        ) : null}
        <p className="mt-2 text-xs text-ink-muted">
          Fuzzing titik sensitif dieksekusi di server (SQL PostGIS), bukan di browser; parameter
          fuzz diteruskan ke endpoint tile.
        </p>
      </section>

      <section className="space-y-2 border-t border-line pt-4">
        <label className="flex items-center justify-between gap-2 text-sm text-ink-muted">
          <span>Terrain 3D (opt-in)</span>
          <input type="checkbox" disabled className="h-4 w-4" />
        </label>
        <p className="text-xs text-ink-muted">
          Phase 3 — sumber DEM belum tersedia. Peta tetap 2D secara default.
        </p>
        <p className="text-xs text-ink-muted">Raster COG + TiTiler (NDVI / NDMI / NBR) — Phase 3.</p>
      </section>

      <section className="border-t border-line pt-4">
        <h4 className="font-display text-sm font-semibold text-forest-700">Legenda</h4>
        {activeLayers.length === 0 ? (
          <p className="mt-2 text-xs text-ink-muted">Tidak ada layer aktif.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {activeLayers.map((id) => (
              <li key={id} className="flex items-center gap-2 text-xs text-ink">
                <span className={`h-2.5 w-2.5 rounded-sm ${LAYER_META[id].swatchClass}`} />
                {LAYER_META[id].label}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-muted">Scale bar metrik tampil di kiri bawah kanvas.</p>
      </section>
    </div>
  );
}
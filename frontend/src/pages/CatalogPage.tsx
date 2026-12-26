import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ApiError, createAoi, PIPELINE_ERROR_MESSAGES } from '../services/api';
import type { AoiFeature, AoiGeometry } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import StatusBadge from '../components/common/StatusBadge';
import PhaseEmptyState from '../components/common/PhaseEmptyState';

const SKALA_OPTIONS = ['1:50.000', '1:25.000', '1:10.000', '1:5.000', '1:2.500'];

function extractGeometry(raw: unknown): AoiGeometry | null {
  if (raw === null || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const candidate = rec.type === 'Feature' ? rec.geometry : raw;
  if (candidate === null || typeof candidate !== 'object') return null;
  const geom = candidate as Record<string, unknown>;
  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
    return { type: 'Polygon', coordinates: geom.coordinates as number[][][] };
  }
  if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
    return { type: 'MultiPolygon', coordinates: geom.coordinates as number[][][][] };
  }
  return null;
}

function hasInvalidLonLat(geometry: AoiGeometry): boolean {
  const numbers: number[] = [];
  const collect = (value: unknown): void => {
    if (typeof value === 'number') numbers.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
  };
  collect(geometry.coordinates);
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    if (Math.abs(numbers[i]) > 180 || Math.abs(numbers[i + 1]) > 90) return true;
  }
  return false;
}

interface UploadError {
  code: string | null;
  message: string;
}

export default function CatalogPage() {
  const token = useAppStore((s) => s.token);
  const aoiItems = useAppStore((s) => s.aoiItems);
  const aoiStatus = useAppStore((s) => s.aoiStatus);
  const loadAoi = useAppStore((s) => s.loadAoi);
  const [nama, setNama] = useState('');
  const [skala, setSkala] = useState(SKALA_OPTIONS[0]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<UploadError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (event: ChangeEvent<HTMLInputElement>): void => {
    setFile(event.target.files?.[0] ?? null);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!token || !file || nama.trim().length === 0 || busy) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setError({ code: null, message: 'File bukan JSON yang valid.' });
        return;
      }
      const geometry = extractGeometry(parsed);
      if (!geometry) {
        setError({
          code: null,
          message: 'File harus berupa GeoJSON Feature (atau geometri) Polygon / MultiPolygon.',
        });
        return;
      }
      if (hasInvalidLonLat(geometry)) {
        setError({ code: 'INVALID_CRS', message: PIPELINE_ERROR_MESSAGES.INVALID_CRS });
        return;
      }
      const feature: AoiFeature = {
        type: 'Feature',
        geometry,
        properties: { nama: nama.trim(), skala },
      };
      const created = await createAoi(token, feature);
      setSuccess(
        `AOI "${created.nama}" dibuat: ${created.luas_ha.toLocaleString('id-ID')} ha pada EPSG:${created.srid_metric}.`,
      );
      setNama('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadAoi();
    } catch (err) {
      if (err instanceof ApiError) {
        const code = err.errorCode;
        setError({
          code,
          message: code && PIPELINE_ERROR_MESSAGES[code] ? PIPELINE_ERROR_MESSAGES[code] : err.message,
        });
      } else {
        setError({ code: 'ERROR_API', message: 'Gagal menghubungi server saat mengunggah AOI.' });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <h1 className="font-display text-xl font-bold text-forest-900">Katalog Data</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Unggah AOI GeoJSON (EPSG:4326) dan lihat daftar AOI terdaftar. Track unggahan lain
            menyusul sesuai fase.
          </p>
        </header>

        <section className="rounded-md border border-line border-t-2 border-t-forest-900 bg-surface p-4">
          <h2 className="font-display text-sm font-semibold text-ink">Unggah AOI (GeoJSON)</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Polygon / MultiPolygon dalam EPSG:4326. Server memvalidasi CRS dan topologi; metrik
            luas dihitung pada CRS terproyeksi.
          </p>
          <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label htmlFor="aoi-nama" className="block text-xs font-medium text-ink">
                Nama AOI
              </label>
              <input
                id="aoi-nama"
                value={nama}
                onChange={(event) => setNama(event.target.value)}
                className="mt-1 w-full rounded-sm border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none focus:border-water-600"
              />
            </div>
            <div>
              <label htmlFor="aoi-skala" className="block text-xs font-medium text-ink">
                Skala
              </label>
              <select
                id="aoi-skala"
                value={skala}
                onChange={(event) => setSkala(event.target.value)}
                className="mt-1 w-full rounded-sm border border-line bg-surface px-3 py-1.5 text-sm text-ink"
              >
                {SKALA_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="aoi-file" className="block text-xs font-medium text-ink">
                File GeoJSON
              </label>
              <input
                id="aoi-file"
                ref={fileInputRef}
                type="file"
                accept=".geojson,.json,application/geo+json,application/json"
                onChange={handleFile}
                className="mt-1 w-full text-xs text-ink-muted file:mr-2 file:rounded-sm file:border file:border-line file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium file:text-ink"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={busy || !file || nama.trim().length === 0}
                className="rounded-sm bg-forest-700 px-4 py-2 text-sm font-semibold text-surface hover:bg-forest-900 disabled:opacity-50"
              >
                {busy ? 'Mengunggah…' : 'Unggah AOI'}
              </button>
            </div>
          </form>
          {error ? (
            <div
              role="alert"
              className="mt-3 rounded-sm border border-geothermal-700 bg-geothermal-50 p-3 text-sm text-geothermal-700"
            >
              {error.code ? <p className="font-mono font-semibold">{error.code}</p> : null}
              <p className="mt-1">{error.message}</p>
            </div>
          ) : null}
          {success ? (
            <p className="mt-3 rounded-sm border border-forest-700 bg-forest-50 p-3 text-sm text-forest-700">
              {success}
            </p>
          ) : null}
        </section>

        <section className="rounded-md border border-line bg-surface p-4">
          <h2 className="font-display text-sm font-semibold text-ink">AOI Terdaftar</h2>
          {aoiStatus === 'loading' ? (
            <p className="mt-2 text-sm text-ink-muted">Memuat…</p>
          ) : aoiItems.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">Belum ada AOI terdaftar.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-ink-muted">
                    <th className="py-2 pr-3 font-medium">Nama</th>
                    <th className="py-2 pr-3 font-medium">Skala</th>
                    <th className="py-2 pr-3 font-medium">Luas (ha)</th>
                    <th className="py-2 pr-3 font-medium">CRS</th>
                    <th className="py-2 font-medium">Centroid (lon, lat)</th>
                  </tr>
                </thead>
                <tbody>
                  {aoiItems.map((aoi) => (
                    <tr key={String(aoi.id)} className="border-b border-line">
                      <td className="py-2 pr-3">
                        <span className="flex flex-wrap items-center gap-2">
                          {aoi.nama}
                          {aoi.is_sample_data ? <StatusBadge kind="sample" /> : null}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-xs">{aoi.skala}</td>
                      <td className="py-2 pr-3 font-mono text-xs">
                        {aoi.luas_ha.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 pr-3 font-mono text-xs">EPSG:{aoi.srid_metric}</td>
                      <td className="py-2 font-mono text-xs">
                        {aoi.centroid[0].toFixed(5)}, {aoi.centroid[1].toFixed(5)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PhaseEmptyState
            capability="Unggah Raster COG (NDVI / NDMI / NBR)"
            phase="Phase 3"
            description="Track raster COG + TiTiler belum tersedia. Peta saat ini hanya menyajikan tile vektor MVT."
            linkTo="/peta"
            linkLabel="Peta Eksplorasi"
          />
          <PhaseEmptyState
            capability="Pengukuran Laboratorium (TSS, pH, dBA, H₂S)"
            phase="Phase 3"
            description="Belum Ada Uji Lapangan / No Field Test Yet. Track measurements terverifikasi dibuka pada Phase 3."
          />
          <PhaseEmptyState
            capability="Foto Ground Check"
            phase="Phase 3"
            description="Unggahan foto verifikasi lapangan (track verified vs indicative) tersedia pada Phase 3."
          />
          <PhaseEmptyState
            capability="Katalog STAC Eksternal"
            phase="Phase 3"
            description="Penjelajahan STAC dan lapisan eksternal (WMS/WFS/WMTS/XYZ/GeoJSON) diambil client-side di browser untuk mencegah SSRF."
            linkTo="/peta"
            linkLabel="Peta Eksplorasi"
          />
        </div>
      </div>
    </div>
  );
}
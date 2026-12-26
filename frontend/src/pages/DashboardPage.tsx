import { Suspense, lazy, useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { useAppStore } from '../store/useAppStore';
import KpiCard from '../components/common/KpiCard';
import StatusBadge from '../components/common/StatusBadge';
import ResolutionWarning from '../components/common/ResolutionWarning';
import PhaseEmptyState from '../components/common/PhaseEmptyState';
import EmptyStateValidator from '../components/charts/EmptyStateValidator';
import { COLORBLIND_RAMPS, cssVar } from '../components/map/mapStyle';

const EChartsWrapper = lazy(() => import('../components/charts/EChartsWrapper'));

const SEASON_LABELS: Record<string, string> = {
  semua: 'Semua Musim',
  kemarau: 'Kemarau',
  hujan: 'Hujan',
};

export default function DashboardPage() {
  const aoiItems = useAppStore((s) => s.aoiItems);
  const aoiStatus = useAppStore((s) => s.aoiStatus);
  const aoiError = useAppStore((s) => s.aoiError);
  const loadAoi = useAppStore((s) => s.loadAoi);
  const season = useAppStore((s) => s.season);
  const theme = useAppStore((s) => s.theme);

  const totalLuas = useMemo(() => aoiItems.reduce((sum, aoi) => sum + aoi.luas_ha, 0), [aoiItems]);
  const srids = useMemo(() => Array.from(new Set(aoiItems.map((aoi) => aoi.srid_metric))), [aoiItems]);
  const hasSample = aoiItems.some((aoi) => aoi.is_sample_data);

  const byScale = useMemo(() => {
    const grouped = new Map<string, number>();
    for (const aoi of aoiItems) {
      grouped.set(aoi.skala, (grouped.get(aoi.skala) ?? 0) + aoi.luas_ha);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [aoiItems]);

  const chartOption: EChartsOption = useMemo(() => {
    const text = cssVar('--color-community-text');
    const textMuted = cssVar('--color-community-text-muted');
    const border = cssVar('--color-community-border');
    const surface = cssVar('--color-community-surface');
    const mono = "'JetBrains Mono', Consolas, monospace";
    return {
      backgroundColor: 'transparent',
      animationDuration: 300,
      animationDurationUpdate: 300,
      color: [...COLORBLIND_RAMPS.vegetationDiverging, ...COLORBLIND_RAMPS.riskSequential],
      textStyle: { fontFamily: "'Inter', system-ui, Arial, sans-serif", fontSize: 11, color: text },
      grid: { left: 56, right: 16, top: 24, bottom: 32 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: surface,
        borderColor: border,
        textStyle: { color: text, fontFamily: mono, fontSize: 11 },
        valueFormatter: (value) => `${Number(value).toLocaleString('id-ID')} ha`,
      },
      xAxis: {
        type: 'category',
        data: byScale.map(([skala]) => skala),
        axisLine: { lineStyle: { color: border } },
        axisTick: { show: false },
        axisLabel: { color: textMuted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: 'ha',
        nameTextStyle: { color: textMuted, fontFamily: mono },
        splitLine: { lineStyle: { type: 'dashed', color: border } },
        axisLabel: { color: textMuted, fontFamily: mono, fontSize: 11 },
      },
      series: [
        {
          name: 'Luas',
          type: 'bar',
          data: byScale.map(([, luas]) => Number(luas.toFixed(2))),
          barMaxWidth: 28,
        },
      ],
    };
    // cssVar() reads live computed styles, so the memo must re-run when data-theme flips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byScale, theme]);

  return (
    <div className="h-full overflow-y-auto p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header>
          <h1 className="font-display text-xl font-bold text-forest-900">Dashboard</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Ringkasan AOI dan status kapabilitas. Musim aktif: {SEASON_LABELS[season]} — filter musim
            diterapkan pada analitik Phase 3.
          </p>
        </header>

        {aoiStatus === 'error' ? (
          <div
            role="alert"
            className="rounded-md border border-geothermal-700 bg-geothermal-50 p-4 text-sm text-geothermal-700"
          >
            <p className="font-semibold">Gagal memuat AOI (kegagalan API, bukan kondisi tanpa data)</p>
            <p className="mt-1">{aoiError}</p>
            <button
              type="button"
              onClick={() => void loadAoi()}
              className="mt-2 rounded-sm border border-geothermal-700 px-2 py-1 text-xs font-semibold hover:bg-geothermal-50"
            >
              Coba Lagi
            </button>
          </div>
        ) : null}

        {aoiStatus === 'loading' ? (
          <p className="text-sm text-ink-muted">Memuat daftar AOI…</p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <KpiCard
            title="Jumlah AOI"
            accent="forest"
            value={String(aoiItems.length)}
            badges={hasSample ? <StatusBadge kind="sample" /> : undefined}
            hint="Sumber: GET /aoi"
          />
          <KpiCard
            title="Total Luas AOI"
            accent="forest"
            value={totalLuas.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
            unit="ha"
            mono
            badges={hasSample ? <StatusBadge kind="sample" /> : undefined}
            hint={
              <span className="font-mono">
                CRS metric: {srids.length > 0 ? srids.map((srid) => `EPSG:${srid}`).join(', ') : '—'}
              </span>
            }
          />
          <KpiCard title="Tren NDVI / NDMI" accent="water">
            <PhaseEmptyState
              capability="Tren NDVI / NDMI"
              phase="Phase 3"
              description="Deret waktu indeks vegetasi memerlukan pipeline Remote-Only dan endpoint fakta analitik (Phase 3)."
              linkTo="/katalog"
              linkLabel="Katalog Data"
            />
          </KpiCard>
          <KpiCard title="Prioritas Ground Check" accent="water">
            <PhaseEmptyState
              capability="Prioritas Ground Check"
              phase="Phase 3"
              description="Dihitung dari skor proximity (Phase 3). Bersifat skrining awal, bukan bukti kausalitas."
              linkTo="/lab"
              linkLabel="Laboratorium Analisis"
            />
          </KpiCard>
          <KpiCard title="Spesies Unik" accent="water">
            <PhaseEmptyState
              capability="Rekap Spesies Unik"
              phase="Phase 3"
              description="Memerlukan deduplikasi silang GBIF / iNaturalist (Phase 3). Titik biodiversitas sementara dapat dilihat di peta."
              linkTo="/peta"
              linkLabel="Peta Eksplorasi"
            />
          </KpiCard>
        </div>

        <section className="rounded-md border border-line border-t-2 border-t-forest-900 bg-surface p-4">
          <h2 className="font-display text-sm font-semibold text-ink">
            Indikator Spasial Otomatis — Luas AOI per Skala
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Dihitung dari data AOI nyata pada CRS terproyeksi; bukan data placeholder.
          </p>
          <div className="mt-3">
            <EmptyStateValidator
              capability="Luas AOI per Skala"
              sampleCount={aoiItems.length}
              minimum={1}
              unit="AOI"
            >
              <Suspense
                fallback={
                  <div className="flex h-[260px] items-center justify-center text-sm text-ink-muted">
                    Memuat modul grafik…
                  </div>
                }
              >
                <EChartsWrapper option={chartOption} height={260} />
              </Suspense>
            </EmptyStateValidator>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="rounded-md border border-line border-t-2 border-t-water-700 bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">
                Uji Baku Mutu Terukur (Lab)
              </h2>
              <StatusBadge kind="no-test" />
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              Belum Ada Uji Lapangan / No Field Test Yet. Pengukuran TSS, pH, dBA, dan H₂S baru
              dapat diunggah pada Phase 3; tidak ada angka yang ditampilkan sampai measurements
              tersedia.
            </p>
          </section>
          <ResolutionWarning />
        </div>
      </div>
    </div>
  );
}
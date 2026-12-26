import PhaseEmptyState from '../components/common/PhaseEmptyState';
import StatusBadge from '../components/common/StatusBadge';

export default function ReportsPage() {
  return (
    <div className="h-full overflow-y-auto p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <h1 className="font-display text-xl font-bold text-forest-900">
            Laporan &amp; Rekomendasi
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Ekspor laporan dan draf rekomendasi belum tersedia pada fase ini. Setiap kemampuan di
            bawah dinamai secara eksplisit beserta fase pengirimnya — tidak ada tombol yang
            berpura-pura berfungsi. Job asinkron yang dilacak dari Laboratorium Analisis tampil
            pada drawer status.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PhaseEmptyState
            capability="Ekspor PDF Profile A (National & International)"
            phase="Phase 3"
            description="Template cetak A4 portrait/landscape dengan print-safe light mode dan insert landscape. Render WeasyPrint asinkron."
            linkTo="/lab"
            linkLabel="Laboratorium Analisis"
          />
          <PhaseEmptyState
            capability="Template PDF Profiles B & C"
            phase="Phase 4"
            description="Varian template laporan tambahan untuk edisi eksternal dan ringkasan eksekutif."
          />
          <PhaseEmptyState
            capability="Tabel Target vs Baseline"
            phase="Phase 3"
            description="Perbandingan target terhadap Baseline tidak dirender sampai fakta analitik tersedia."
            linkTo="/lab"
            linkLabel="Laboratorium Analisis"
          />
          <PhaseEmptyState
            capability="Draf Rekomendasi AI"
            phase="Phase 4"
            description="Draf deterministik-fakta-dahuluan dengan fallback rule-based; selalu berlabel Draft AI dan memerlukan tinjauan manusia."
          />
          <PhaseEmptyState
            capability="What-If Sandbox"
            phase="Phase 4"
            description="Sandbox sensitivitas bobot di atas hasil terkomputasi. Bukan bagian dari MVP saat ini."
          />
          <PhaseEmptyState
            capability="Penyelarasan RKL-RPL / AMDAL / IFC EHS"
            phase="Phase 4"
            description="Pemetaan temuan ke klausul RKL-RPL, AMDAL, dan IFC EHS memerlukan mesin aturan Phase 3 terlebih dahulu."
          />
        </div>

        <section className="rounded-md border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-ink">Status Konten Laporan</h2>
            <StatusBadge kind="draft" />
            <StatusBadge kind="draft-ai" />
            <StatusBadge kind="no-test" />
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            Sampai uji lapangan dan penilaian ahli tersedia, seluruh keluaran bersifat Indikatif /
            Draft, berstatus Belum Ada Uji Lapangan, dan HCV 1–4 tetap Preliminary HCV Screening.
          </p>
        </section>
      </div>
    </div>
  );
}
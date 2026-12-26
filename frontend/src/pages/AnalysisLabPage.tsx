import { useState } from 'react';
import type { FormEvent } from 'react';
import PhaseEmptyState from '../components/common/PhaseEmptyState';
import ResolutionWarning from '../components/common/ResolutionWarning';
import StatusBadge from '../components/common/StatusBadge';
import { useAppStore } from '../store/useAppStore';

export default function AnalysisLabPage() {
  const setJobId = useAppStore((s) => s.setJobId);
  const [jobInput, setJobInput] = useState('');

  const handleTrack = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const id = jobInput.trim();
    if (id) setJobId(id);
  };

  return (
    <div className="h-full overflow-y-auto p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <h1 className="font-display text-xl font-bold text-forest-900">Laboratorium Analisis</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Semua indikator di hub ini adalah skrining awal, bukan bukti kausalitas dan bukan
            pengganti uji laboratorium. Status saat ini: <StatusBadge kind="no-test" /> Belum Ada
            Uji Lapangan / No Field Test Yet.
          </p>
        </header>

        <section className="rounded-md border border-line bg-surface p-4">
          <h2 className="font-display text-sm font-semibold text-forest-700">Lacak Job Asinkron</h2>
          <p className="mt-1 text-xs text-ink-muted">
            {'Masukkan job_id yang diterbitkan server untuk memantau progres melalui GET /jobs/<job_id>. Drawer status terbuka otomatis.'}
          </p>
          <form onSubmit={handleTrack} className="mt-3 flex flex-wrap gap-2">
            <input
              value={jobInput}
              onChange={(event) => setJobInput(event.target.value)}
              placeholder="job_id"
              aria-label="Job ID"
              className="w-full max-w-xs rounded-sm border border-line bg-surface px-3 py-1.5 font-mono text-sm text-ink outline-none focus:border-water-600"
            />
            <button
              type="submit"
              disabled={jobInput.trim().length === 0}
              className="rounded-sm bg-forest-700 px-3 py-1.5 text-sm font-semibold text-surface hover:bg-forest-900 disabled:opacity-50"
            >
              Lacak
            </button>
          </form>
        </section>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PhaseEmptyState
            capability="Deret Waktu NDVI / NDMI / NBR"
            phase="Phase 3"
            description="Pipeline Remote-Only dan endpoint fakta analitik terpadu belum tersedia. Grafik tidak dirender tanpa data nyata."
            linkTo="/katalog"
            linkLabel="Katalog Data"
          />
          <PhaseEmptyState
            capability="SAR VV/VH"
            phase="Phase 3"
            description="Analisis backscatter SAR untuk struktur tegakan dan kelembapan tersedia pada Phase 3."
            linkTo="/katalog"
            linkLabel="Katalog Data"
          />
          <PhaseEmptyState
            capability="Flow-Path, Cost-Distance & Euclidean Buffer"
            phase="Phase 3"
            description="Mesin proximity 3 tingkat dengan metrik pada CRS terproyeksi (meter). Hasil adalah indikator skrining awal, bukan bukti kausalitas."
            linkTo="/peta"
            linkLabel="Peta Eksplorasi"
          />
          <PhaseEmptyState
            capability="Overlay & Skor Skrining Transparan"
            phase="Phase 3"
            description="Overlay aturan (rule_profiles) dan skor skrining transparan belum tersedia; tidak ada skor yang ditampilkan saat ini."
            linkTo="/peta"
            linkLabel="Peta Eksplorasi"
          />
          <PhaseEmptyState
            capability="Preliminary HCV Screening (HCV 1–4)"
            phase="Phase 4"
            description="Tanpa penilaian ahli, HCV 1–4 hanya berstatus Preliminary HCV Screening, bukan penetapan HCV resmi."
          />
          <PhaseEmptyState
            capability="Slot Partisipatif HCV 5–6"
            phase="Phase 4"
            description="Slot manual partisipatif untuk HCV 5–6. Berstatus Not Assessed bila kosong."
          />
        </div>

        <ResolutionWarning />
      </div>
    </div>
  );
}
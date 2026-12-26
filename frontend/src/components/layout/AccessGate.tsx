import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, gateLogin } from '../../services/api';
import { useAppStore } from '../../store/useAppStore';
import StatusBadge from '../common/StatusBadge';

const PILLARS = [
  {
    name: 'Hutan',
    dotClass: 'bg-forest-700',
    textClass: 'text-forest-700',
    desc: 'Tutupan hutan, NDVI / NDMI / NBR, dan biodiversitas.',
  },
  {
    name: 'Air',
    dotClass: 'bg-water-600',
    textClass: 'text-water-700',
    desc: 'DAS, Flow-Path, serta kualitas air (TSS, pH).',
  },
  {
    name: 'Geothermal',
    dotClass: 'bg-geothermal-600',
    textClass: 'text-geothermal-700',
    desc: 'Manifestasi permukaan dan skrining tekanan (H₂S, dBA).',
  },
  {
    name: 'Masyarakat',
    dotClass: 'bg-ink-muted',
    textClass: 'text-ink',
    desc: 'Titik sensitif dengan Spatial Fuzzing di sisi server.',
  },
];

function ContourBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 800"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
      fill="none"
      stroke="var(--color-forest-900)"
      strokeWidth="1.2"
    >
      <path d="M0 70 C 120 30, 240 110, 360 70 S 560 30, 600 80" />
      <path d="M0 150 C 140 110, 260 190, 380 150 S 560 110, 600 160" />
      <path d="M0 230 C 110 190, 250 270, 370 230 S 550 190, 600 240" />
      <path d="M0 310 C 130 270, 240 350, 360 310 S 570 270, 600 320" />
      <path d="M0 560 C 120 520, 260 600, 380 560 S 560 520, 600 570" />
      <path d="M0 640 C 140 600, 250 680, 370 640 S 550 600, 600 650" />
      <path d="M0 720 C 110 680, 240 760, 360 720 S 570 680, 600 730" />
      <path d="M210 430 C 250 380, 350 380, 390 430 C 430 480, 350 540, 300 530 C 250 520, 170 480, 210 430 Z" />
      <path d="M250 440 C 280 410, 330 410, 355 440 C 380 470, 330 505, 300 500 C 270 495, 220 470, 250 440 Z" />
    </svg>
  );
}

export default function AccessGate() {
  const setSession = useAppStore((s) => s.setSession);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const [kode, setKode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const trimmed = kode.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await gateLogin(trimmed);
      setSession(res.token, res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Tidak dapat menghubungi server. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <section className="relative order-2 bg-forest-50 p-8 md:order-1 md:w-[58%]">
        <ContourBackdrop />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-base font-bold text-forest-900">
              Geoforest_Monitoring
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-sm border border-line bg-surface px-2 py-1 text-xs font-medium text-ink hover:bg-muted"
              aria-label="Ganti tema Light/Dark"
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
          </div>
          <h1 className="mt-8 max-w-md font-display text-2xl font-bold leading-snug text-forest-900">
            Satu platform pemantauan untuk empat pilar lanskap.
          </h1>
          <div className="mt-8 grid max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
            {PILLARS.map((pillar) => (
              <div key={pillar.name} className="rounded-md border border-line bg-surface p-4">
                <p className={`flex items-center gap-2 font-display text-sm font-semibold ${pillar.textClass}`}>
                  <span className={`h-2.5 w-2.5 rounded-sm ${pillar.dotClass}`} />
                  {pillar.name}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{pillar.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex items-center gap-3">
            <StatusBadge kind="remote" label="Remote-Only Siap" />
            <span className="text-xs text-ink-muted">
              Pipeline data satelit &amp; katalog publik; uji lapangan menyusul.
            </span>
          </div>
        </div>
      </section>

      <section className="order-1 flex items-start justify-center bg-canvas p-6 md:order-2 md:w-[42%] md:items-center">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm rounded-md border border-line bg-surface p-6"
        >
          <p className="font-display text-xs font-semibold text-forest-700">Geoforest_Monitoring</p>
          <h2 className="mt-1 font-display text-lg font-bold text-ink">Akses Dashboard</h2>
          <label htmlFor="kode" className="mt-5 block text-sm font-medium text-ink">
            KODE — NIM / NIP / NRP
          </label>
          <input
            id="kode"
            value={kode}
            onChange={(event) => setKode(event.target.value)}
            autoComplete="off"
            placeholder="Masukkan KODE Anda"
            className="mt-1.5 w-full rounded-sm border border-line bg-surface px-3 py-2 font-mono text-sm text-ink outline-none focus:border-water-600"
          />
          {error ? (
            <p
              role="alert"
              className="mt-2 rounded-sm border border-geothermal-700 bg-geothermal-50 px-2 py-1.5 text-sm text-geothermal-700"
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy || kode.trim().length === 0}
            className="mt-4 w-full rounded-sm bg-forest-700 px-4 py-2 text-sm font-semibold text-surface hover:bg-forest-900 disabled:opacity-50"
          >
            {busy ? 'Memverifikasi…' : 'Masuk ke Dashboard'}
          </button>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Setiap akses dicatat (KODE, waktu, sesi) dan memicu peringatan email ke pengelola.
            Login hanya sah bila server menerbitkan token.
          </p>
        </form>
      </section>
    </div>
  );
}
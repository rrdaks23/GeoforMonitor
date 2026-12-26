import { useEffect, useState } from 'react';
import { ApiError, fetchJob, PIPELINE_ERROR_MESSAGES } from '../../services/api';
import type { JobStatus } from '../../services/api';
import { useAppStore } from '../../store/useAppStore';

const ACTIVE_STATES = ['queued', 'pending', 'running', 'started'];

export default function JobDrawer() {
  const jobId = useAppStore((s) => s.jobId);
  const token = useAppStore((s) => s.token);
  const setJobId = useAppStore((s) => s.setJobId);
  const [job, setJob] = useState<JobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId || !token) return;
    let cancelled = false;
    let timer: number | undefined;
    setJob(null);
    setError(null);
    const poll = async (): Promise<void> => {
      try {
        const status = await fetchJob(token, jobId);
        if (cancelled) return;
        setJob(status);
        setError(null);
        if (ACTIVE_STATES.includes(status.state)) {
          timer = window.setTimeout(() => void poll(), 3000);
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
        timer = window.setTimeout(() => void poll(), 5000);
      }
    };
    void poll();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [jobId, token]);

  if (!jobId) return null;

  const progress = job ? Math.max(0, Math.min(100, job.progress)) : 0;

  return (
    <aside
      className="no-print fixed bottom-0 right-0 z-40 w-full max-w-[320px] overflow-y-auto border-l border-line bg-surface p-4"
      style={{ top: 'var(--layout-header-height)' }}
      aria-label="Status job asinkron"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-sm font-semibold text-forest-700">Status Job</h3>
        <button
          type="button"
          onClick={() => setJobId(null)}
          className="rounded-sm border border-line px-2 py-0.5 text-xs text-ink-muted hover:bg-muted"
        >
          Tutup
        </button>
      </div>
      <p className="mt-2 break-all font-mono text-xs text-ink">{jobId}</p>

      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-sm border border-geothermal-700 bg-geothermal-50 px-2 py-1.5 text-xs text-geothermal-700"
        >
          {error}
        </p>
      ) : null}

      {job ? (
        <div className="mt-3 space-y-3">
          <p className="text-xs text-ink-muted">
            State: <span className="font-mono font-semibold text-ink">{job.state}</span>
          </p>
          <div>
            <div className="h-1.5 w-full rounded-sm bg-muted">
              <div
                className="h-full rounded-sm bg-water-600"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1 font-mono text-[11px] text-ink-muted">{progress}%</p>
          </div>
          {job.error_code ? (
            <div className="rounded-sm border border-geothermal-700 bg-geothermal-50 p-2 text-xs text-geothermal-700">
              <p className="font-mono font-semibold">{job.error_code}</p>
              <p className="mt-1">
                {PIPELINE_ERROR_MESSAGES[job.error_code] ?? 'Kode kegagalan tidak dikenal.'}
              </p>
            </div>
          ) : null}
          {job.result_url ? (
            <a
              href={job.result_url}
              className="inline-block text-sm font-medium text-water-700 hover:underline"
            >
              Unduh Hasil
            </a>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">Memuat status…</p>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">
        Polling GET /jobs setiap 3 detik selama job aktif; berhenti otomatis pada state terminal.
      </p>
    </aside>
  );
}
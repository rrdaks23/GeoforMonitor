import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ApiError,
  adminLogin,
  createAllowlistRow,
  fetchAccessLogs,
  fetchAllowlist,
  importAllowlistCsv,
  revokeAllowlistRow,
} from '../services/api';
import type { AccessLogRow, AllowlistRow, CsvImportResult } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import StatusBadge from '../components/common/StatusBadge';

const PAGE_SIZE = 50;

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('id-ID');
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

function AdminLogin() {
  const setAdminToken = useAppStore((s) => s.setAdminToken);
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!passphrase || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await adminLogin(passphrase);
      setAdminToken(res.admin_token);
    } catch (err) {
      setError(errorMessage(err, 'Gagal menghubungi server.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full items-start justify-center overflow-y-auto p-6 md:items-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-md border border-line bg-surface p-6"
      >
        <h1 className="font-display text-lg font-bold text-forest-900">Administrasi</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Login admin terpisah dari gate KODE. Passphrase dikelola melalui environment variable
          server, tidak pernah disimpan di kode sumber.
        </p>
        <label htmlFor="admin-passphrase" className="mt-5 block text-sm font-medium text-ink">
          Passphrase Admin
        </label>
        <input
          id="admin-passphrase"
          type="password"
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
          autoComplete="off"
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
          disabled={busy || passphrase.length === 0}
          className="mt-4 w-full rounded-sm bg-forest-700 px-4 py-2 text-sm font-semibold text-surface hover:bg-forest-900 disabled:opacity-50"
        >
          {busy ? 'Memverifikasi…' : 'Masuk Admin'}
        </button>
      </form>
    </div>
  );
}

interface AdminConsoleProps {
  adminToken: string;
  onLogout: () => void;
}

function AdminConsole({ adminToken, onLogout }: AdminConsoleProps) {
  const [tab, setTab] = useState<'allowlist' | 'logs'>('allowlist');

  const [rows, setRows] = useState<AllowlistRow[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [listBusy, setListBusy] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [addNama, setAddNama] = useState('');
  const [addPeran, setAddPeran] = useState('');
  const [addKode, setAddKode] = useState('');
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvResult, setCsvResult] = useState<CsvImportResult | null>(null);

  const [logs, setLogs] = useState<AccessLogRow[]>([]);
  const [logStatus, setLogStatus] = useState('');
  const [logsBusy, setLogsBusy] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  const loadRows = useCallback(async (): Promise<void> => {
    setListBusy(true);
    setListError(null);
    try {
      const res = await fetchAllowlist(adminToken, PAGE_SIZE, offset);
      setRows(res.items);
      setTotal(res.total);
    } catch (err) {
      setListError(errorMessage(err, 'Gagal memuat allowlist.'));
    } finally {
      setListBusy(false);
    }
  }, [adminToken, offset]);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const loadLogs = useCallback(async (): Promise<void> => {
    setLogsBusy(true);
    setLogsError(null);
    try {
      const res = await fetchAccessLogs(adminToken, logStatus, 100);
      setLogs(res.items);
    } catch (err) {
      setLogsError(errorMessage(err, 'Gagal memuat log akses.'));
    } finally {
      setLogsBusy(false);
    }
  }, [adminToken, logStatus]);

  useEffect(() => {
    if (tab === 'logs') void loadLogs();
  }, [tab, loadLogs]);

  const handleAdd = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (addBusy || !addNama.trim() || !addPeran.trim() || !addKode.trim()) return;
    setAddBusy(true);
    setAddError(null);
    setAddSuccess(null);
    try {
      await createAllowlistRow(adminToken, {
        nama: addNama.trim(),
        peran: addPeran.trim(),
        kode: addKode.trim(),
      });
      setAddSuccess(`KODE ${addKode.trim()} ditambahkan.`);
      setAddNama('');
      setAddPeran('');
      setAddKode('');
      await loadRows();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setAddError('KODE sudah terdaftar (409 duplikat).');
      } else {
        setAddError(errorMessage(err, 'Gagal menambah entri allowlist.'));
      }
    } finally {
      setAddBusy(false);
    }
  };

  const handleCsvFile = (event: ChangeEvent<HTMLInputElement>): void => {
    setCsvFile(event.target.files?.[0] ?? null);
    setCsvError(null);
    setCsvResult(null);
  };

  const handleCsvImport = async (): Promise<void> => {
    if (!csvFile || csvBusy) return;
    setCsvBusy(true);
    setCsvError(null);
    setCsvResult(null);
    try {
      const result = await importAllowlistCsv(adminToken, csvFile);
      setCsvResult(result);
      await loadRows();
    } catch (err) {
      setCsvError(errorMessage(err, 'Gagal mengimpor CSV.'));
    } finally {
      setCsvBusy(false);
    }
  };

  const handleRevoke = async (row: AllowlistRow): Promise<void> => {
    if (!window.confirm(`Cabut akses KODE ${row.kode} (${row.nama})?`)) return;
    setListError(null);
    try {
      await revokeAllowlistRow(adminToken, row.id);
      await loadRows();
    } catch (err) {
      setListError(errorMessage(err, 'Gagal mencabut akses.'));
    }
  };

  const tabClass = (active: boolean): string =>
    `rounded-sm px-3 py-1.5 text-sm font-medium ${
      active ? 'bg-water-50 text-water-700' : 'text-ink-muted hover:bg-muted'
    }`;

  return (
    <div className="h-full overflow-y-auto p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-forest-900">Administrasi</h1>
            <p className="mt-1 text-sm text-ink-muted">
              Kelola allowlist KODE dan tinjau log akses gate.
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-sm border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-muted"
          >
            Keluar Admin
          </button>
        </header>

        <div className="flex gap-2">
          <button type="button" onClick={() => setTab('allowlist')} className={tabClass(tab === 'allowlist')}>
            Allowlist
          </button>
          <button type="button" onClick={() => setTab('logs')} className={tabClass(tab === 'logs')}>
            Log Akses
          </button>
        </div>

        {tab === 'allowlist' ? (
          <div className="space-y-5">
            <section className="rounded-md border border-line bg-surface p-4">
              <h2 className="font-display text-sm font-semibold text-ink">Tambah Entri</h2>
              <form onSubmit={handleAdd} className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-4">
                <input
                  value={addNama}
                  onChange={(event) => setAddNama(event.target.value)}
                  placeholder="Nama"
                  aria-label="Nama"
                  className="rounded-sm border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none focus:border-water-600"
                />
                <input
                  value={addPeran}
                  onChange={(event) => setAddPeran(event.target.value)}
                  placeholder="Peran"
                  aria-label="Peran"
                  className="rounded-sm border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none focus:border-water-600"
                />
                <input
                  value={addKode}
                  onChange={(event) => setAddKode(event.target.value)}
                  placeholder="KODE (NIM / NIP / NRP)"
                  aria-label="KODE"
                  className="rounded-sm border border-line bg-surface px-3 py-1.5 font-mono text-sm text-ink outline-none focus:border-water-600"
                />
                <button
                  type="submit"
                  disabled={addBusy || !addNama.trim() || !addPeran.trim() || !addKode.trim()}
                  className="rounded-sm bg-forest-700 px-3 py-1.5 text-sm font-semibold text-surface hover:bg-forest-900 disabled:opacity-50"
                >
                  {addBusy ? 'Menyimpan…' : 'Tambah'}
                </button>
              </form>
              {addError ? (
                <p role="alert" className="mt-2 text-sm text-geothermal-700">
                  {addError}
                </p>
              ) : null}
              {addSuccess ? <p className="mt-2 text-sm text-forest-700">{addSuccess}</p> : null}
            </section>

            <section className="rounded-md border border-line bg-surface p-4">
              <h2 className="font-display text-sm font-semibold text-ink">Impor CSV</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Header wajib: <span className="font-mono">ID,Nama,Peran,KODE</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFile}
                  aria-label="File CSV allowlist"
                  className="text-xs text-ink-muted file:mr-2 file:rounded-sm file:border file:border-line file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium file:text-ink"
                />
                <button
                  type="button"
                  onClick={() => void handleCsvImport()}
                  disabled={!csvFile || csvBusy}
                  className="rounded-sm bg-forest-700 px-3 py-1.5 text-sm font-semibold text-surface hover:bg-forest-900 disabled:opacity-50"
                >
                  {csvBusy ? 'Mengimpor…' : 'Impor CSV'}
                </button>
              </div>
              {csvError ? (
                <p role="alert" className="mt-2 text-sm text-geothermal-700">
                  {csvError}
                </p>
              ) : null}
              {csvResult ? (
                <div className="mt-3 text-sm">
                  <p className="text-ink">
                    Masuk: <span className="font-mono font-semibold">{csvResult.inserted}</span> ·
                    Dilewati: <span className="font-mono font-semibold">{csvResult.skipped}</span> ·
                    Galat: <span className="font-mono font-semibold">{csvResult.errors.length}</span>
                  </p>
                  {csvResult.errors.length > 0 ? (
                    <ul className="mt-2 space-y-1 text-xs text-geothermal-700">
                      {csvResult.errors.map((item) => (
                        <li key={`${item.row}-${item.reason}`}>
                          Baris <span className="font-mono">{item.row}</span>: {item.reason}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </section>

            <section className="rounded-md border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-ink">Daftar Allowlist</h2>
                <span className="font-mono text-xs text-ink-muted">
                  {total === 0 ? '0' : `${offset + 1}–${Math.min(offset + PAGE_SIZE, total)}`} / {total}
                </span>
              </div>
              {listError ? (
                <p role="alert" className="mt-2 text-sm text-geothermal-700">
                  {listError}
                </p>
              ) : null}
              {listBusy ? (
                <p className="mt-2 text-sm text-ink-muted">Memuat…</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs text-ink-muted">
                        <th className="py-2 pr-3 font-medium">Nama</th>
                        <th className="py-2 pr-3 font-medium">Peran</th>
                        <th className="py-2 pr-3 font-medium">KODE</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 pr-3 font-medium">Dibuat</th>
                        <th className="py-2 font-medium">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={String(row.id)} className="border-b border-line">
                          <td className="py-2 pr-3">{row.nama}</td>
                          <td className="py-2 pr-3">{row.peran}</td>
                          <td className="py-2 pr-3 font-mono text-xs">{row.kode}</td>
                          <td className="py-2 pr-3">
                            {row.status_aktif ? (
                              <StatusBadge kind="verified" label="Aktif" />
                            ) : (
                              <StatusBadge kind="draft" label="Dicabut" />
                            )}
                          </td>
                          <td className="py-2 pr-3 font-mono text-xs">{formatTime(row.created_at)}</td>
                          <td className="py-2">
                            <button
                              type="button"
                              onClick={() => void handleRevoke(row)}
                              disabled={!row.status_aktif}
                              className="rounded-sm border border-geothermal-700 px-2 py-0.5 text-xs font-semibold text-geothermal-700 hover:bg-geothermal-50 disabled:opacity-40"
                            >
                              Cabut
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                  disabled={offset === 0 || listBusy}
                  className="rounded-sm border border-line px-3 py-1 text-xs font-medium text-ink-muted hover:bg-muted disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setOffset(offset + PAGE_SIZE)}
                  disabled={offset + PAGE_SIZE >= total || listBusy}
                  className="rounded-sm border border-line px-3 py-1 text-xs font-medium text-ink-muted hover:bg-muted disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </section>
          </div>
        ) : (
          <section className="rounded-md border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">Log Akses Gate</h2>
              <select
                value={logStatus}
                onChange={(event) => setLogStatus(event.target.value)}
                aria-label="Filter status log"
                className="rounded-sm border border-line bg-surface px-2 py-1 text-xs text-ink"
              >
                <option value="">Semua Status</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="DENIED">DENIED</option>
              </select>
            </div>
            {logsError ? (
              <p role="alert" className="mt-2 text-sm text-geothermal-700">
                {logsError}
              </p>
            ) : null}
            {logsBusy ? (
              <p className="mt-2 text-sm text-ink-muted">Memuat…</p>
            ) : logs.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Tidak ada log untuk filter ini.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs text-ink-muted">
                      <th className="py-2 pr-3 font-medium">Waktu</th>
                      <th className="py-2 pr-3 font-medium">KODE</th>
                      <th className="py-2 pr-3 font-medium">Nama</th>
                      <th className="py-2 pr-3 font-medium">Peran</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 pr-3 font-medium">Sesi</th>
                      <th className="py-2 font-medium">User Agent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log) => (
                      <tr key={String(log.id)} className="border-b border-line">
                        <td className="py-2 pr-3 font-mono text-xs">{formatTime(log.accessed_at)}</td>
                        <td className="py-2 pr-3 font-mono text-xs">{log.kode_ref}</td>
                        <td className="py-2 pr-3">{log.nama_snapshot}</td>
                        <td className="py-2 pr-3">{log.peran_snapshot}</td>
                        <td className="py-2 pr-3">
                          {log.status === 'SUCCESS' ? (
                            <StatusBadge kind="verified" label="SUCCESS" />
                          ) : log.status === 'DENIED' ? (
                            <StatusBadge kind="no-test" label="DENIED" />
                          ) : (
                            <StatusBadge kind="draft" label={log.status} />
                          )}
                        </td>
                        <td className="max-w-[140px] truncate py-2 pr-3 font-mono text-xs">
                          {log.session_id}
                        </td>
                        <td className="max-w-[220px] truncate py-2 text-xs text-ink-muted">
                          {log.user_agent}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const adminToken = useAppStore((s) => s.adminToken);
  const setAdminToken = useAppStore((s) => s.setAdminToken);

  if (!adminToken) return <AdminLogin />;
  return <AdminConsole adminToken={adminToken} onLogout={() => setAdminToken(null)} />;
}
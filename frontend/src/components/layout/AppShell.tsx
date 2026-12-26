import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import type { Season } from '../../store/useAppStore';
import JobDrawer from './JobDrawer';

interface Hub {
  to: string;
  label: string;
  shortLabel: string;
  icon: string;
  primary: boolean;
}

const HUBS: Hub[] = [
  {
    to: '/',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: 'M3 3h8v8H3V3zm10 0h8v5h-8V3zm0 7h8v14h-8V10zM3 13h8v8H3v-8z',
    primary: true,
  },
  {
    to: '/peta',
    label: 'Peta Eksplorasi',
    shortLabel: 'Peta',
    icon: 'M12 2l8 4v12l-8 4-8-4V6l8-4zm0 2.2L6 7v10l6 3 6-3V7l-6-2.8z',
    primary: true,
  },
  {
    to: '/lab',
    label: 'Laboratorium Analisis',
    shortLabel: 'Lab',
    icon: 'M9 2h6v2h-1v5.2l4.8 8.6A2 2 0 0117 21H7a2 2 0 01-1.8-3.2L10 9.2V4H9V2z',
    primary: true,
  },
  {
    to: '/laporan',
    label: 'Laporan & Rekomendasi',
    shortLabel: 'Laporan',
    icon: 'M6 2h9l5 5v15H6V2zm8 1.5V9h5.5L14 3.5z',
    primary: false,
  },
  {
    to: '/katalog',
    label: 'Katalog Data',
    shortLabel: 'Katalog',
    icon: 'M12 2c4.4 0 8 1.3 8 3v14c0 1.7-3.6 3-8 3s-8-1.3-8-3V5c0-1.7 3.6-3 8-3zm0 2C8.7 4 6 4.9 6 5.5S8.7 7 12 7s6-.9 6-1.5S15.3 4 12 4z',
    primary: true,
  },
  {
    to: '/admin',
    label: 'Administrasi',
    shortLabel: 'Admin',
    icon: 'M12 2l8 3v6c0 5-3.4 8.6-8 11-4.6-2.4-8-6-8-11V5l8-3z',
    primary: false,
  },
];

function HubIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function AppShell() {
  const user = useAppStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const aoiId = useAppStore((s) => s.aoiId);
  const setAoiId = useAppStore((s) => s.setAoiId);
  const season = useAppStore((s) => s.season);
  const setSeason = useAppStore((s) => s.setSeason);
  const aoiItems = useAppStore((s) => s.aoiItems);
  const loadAoi = useAppStore((s) => s.loadAoi);
  const mapPanelOpen = useAppStore((s) => s.mapPanelOpen);
  const setMapPanelOpen = useAppStore((s) => s.setMapPanelOpen);
  const clearSession = useAppStore((s) => s.clearSession);
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    void loadAoi();
  }, [loadAoi]);

  const navClass = (isActive: boolean): string =>
    `flex items-center gap-3 rounded-sm px-2 py-2 text-sm font-medium xl:px-3 ${
      isActive ? 'bg-water-50 text-water-700' : 'text-ink-muted hover:bg-muted hover:text-ink'
    }`;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="no-print flex h-header shrink-0 items-center gap-3 border-b border-line bg-surface px-4">
        <span className="whitespace-nowrap font-display text-sm font-bold text-forest-900">
          Geoforest_Monitoring
        </span>
        <div className="ml-auto flex items-center gap-2">
          <select
            aria-label="Pilih AOI"
            value={aoiId ?? ''}
            onChange={(event) => setAoiId(event.target.value || null)}
            className="hidden max-w-[180px] rounded-sm border border-line bg-surface px-2 py-1 text-xs text-ink sm:block"
          >
            <option value="">Semua AOI</option>
            {aoiItems.map((aoi) => (
              <option key={String(aoi.id)} value={String(aoi.id)}>
                {aoi.nama}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter musim"
            value={season}
            onChange={(event) => setSeason(event.target.value as Season)}
            className="hidden rounded-sm border border-line bg-surface px-2 py-1 text-xs text-ink sm:block"
          >
            <option value="semua">Semua Musim</option>
            <option value="kemarau">Kemarau</option>
            <option value="hujan">Hujan</option>
          </select>
          {location.pathname === '/peta' ? (
            <button
              type="button"
              onClick={() => setMapPanelOpen(!mapPanelOpen)}
              className="hidden rounded-sm border border-line px-2 py-1 text-xs text-ink-muted hover:bg-muted md:inline-flex"
            >
              {mapPanelOpen ? 'Tutup Panel Peta' : 'Buka Panel Peta'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Ganti tema Light/Dark"
            className="rounded-sm border border-line px-2 py-1 text-xs font-medium text-ink hover:bg-muted"
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
          <div className="hidden flex-col items-end leading-tight lg:flex">
            <span className="text-xs font-semibold text-ink">{user?.nama}</span>
            <span className="text-[11px] text-ink-muted">{user?.peran}</span>
          </div>
          <button
            type="button"
            onClick={clearSession}
            className="rounded-sm border border-line px-2 py-1 text-xs text-ink-muted hover:bg-muted"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="no-print hidden shrink-0 flex-col border-r border-line bg-surface md:flex md:w-rail xl:w-sidebar">
          <p className="hidden px-4 pb-1 pt-4 font-display text-[11px] font-semibold uppercase tracking-wider text-forest-700 xl:block">
            Navigasi
          </p>
          <nav className="mt-2 flex-1 space-y-1 px-2 xl:px-3">
            {HUBS.map((hub) => (
              <NavLink
                key={hub.to}
                to={hub.to}
                end={hub.to === '/'}
                title={hub.label}
                className={({ isActive }) => navClass(isActive)}
              >
                <HubIcon d={hub.icon} />
                <span className="hidden xl:inline">{hub.label}</span>
              </NavLink>
            ))}
          </nav>
          <p className="hidden border-t border-line p-4 text-[11px] leading-relaxed text-ink-muted xl:block">
            Indikator spasial bersifat skrining awal, bukan bukti kausalitas.
          </p>
        </aside>

        <main className="min-w-0 flex-1 overflow-hidden pb-14 md:pb-0">
          <Outlet />
        </main>
      </div>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex h-14 items-stretch border-t border-line bg-surface md:hidden">
        {HUBS.filter((hub) => hub.primary).map((hub) => (
          <NavLink
            key={hub.to}
            to={hub.to}
            end={hub.to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                isActive ? 'text-water-700' : 'text-ink-muted'
              }`
            }
          >
            <HubIcon d={hub.icon} />
            {hub.shortLabel}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-ink-muted"
        >
          <HubIcon d="M4 6h16v2H4V6zm0 5h16v2H4v-2zm0 5h16v2H4v-2z" />
          Lainnya
        </button>
      </nav>

      {drawerOpen ? (
        <div className="no-print fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0"
            style={{ backgroundColor: 'var(--color-community-text)', opacity: 0.4 }}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-md border-t border-line bg-surface p-4">
            <h3 className="font-display text-sm font-semibold text-forest-700">Lainnya</h3>
            <div className="mt-3 space-y-1">
              {HUBS.filter((hub) => !hub.primary).map((hub) => (
                <NavLink
                  key={hub.to}
                  to={hub.to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) => navClass(isActive)}
                >
                  <HubIcon d={hub.icon} />
                  {hub.label}
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <JobDrawer />
    </div>
  );
}
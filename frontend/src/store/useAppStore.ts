import { create } from 'zustand';
import type { AoiItem, GateUser } from '../services/api';
import { fetchAoi } from '../services/api';
import type { LayerId } from '../components/map/mapStyle';
import { INITIAL_LAYERS } from '../components/map/mapStyle';

export type Theme = 'light' | 'dark';
export type Season = 'semua' | 'kemarau' | 'hujan';
export type AoiStatus = 'idle' | 'loading' | 'ready' | 'error';

interface AppState {
  token: string | null;
  user: GateUser | null;
  adminToken: string | null;
  theme: Theme;
  aoiId: string | null;
  season: Season;
  aoiItems: AoiItem[];
  aoiStatus: AoiStatus;
  aoiError: string | null;
  activeLayers: LayerId[];
  fuzzing: boolean;
  mapPanelOpen: boolean;
  jobId: string | null;
  setSession: (token: string, user: GateUser) => void;
  clearSession: () => void;
  setAdminToken: (token: string | null) => void;
  toggleTheme: () => void;
  setAoiId: (id: string | null) => void;
  setSeason: (season: Season) => void;
  loadAoi: () => Promise<void>;
  toggleLayer: (id: LayerId) => void;
  setFuzzing: (value: boolean) => void;
  setMapPanelOpen: (value: boolean) => void;
  setJobId: (id: string | null) => void;
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // penyimpanan browser tidak tersedia; sesi tetap berjalan di memori
  }
}

function readStoredUser(): GateUser | null {
  const raw = readStorage('gm.user');
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed !== null && typeof parsed === 'object') {
      const rec = parsed as Record<string, unknown>;
      if (typeof rec.nama === 'string' && typeof rec.peran === 'string') {
        return { nama: rec.nama, peran: rec.peran };
      }
    }
  } catch {
    // data tersimpan rusak; anggap belum login
  }
  return null;
}

export const useAppStore = create<AppState>((set, get) => ({
  token: readStorage('gm.token'),
  user: readStoredUser(),
  adminToken: readStorage('gm.adminToken'),
  theme: readStorage('gm.theme') === 'dark' ? 'dark' : 'light',
  aoiId: null,
  season: 'semua',
  aoiItems: [],
  aoiStatus: 'idle',
  aoiError: null,
  activeLayers: INITIAL_LAYERS,
  fuzzing: true,
  mapPanelOpen: true,
  jobId: null,

  setSession: (token, user) => {
    writeStorage('gm.token', token);
    writeStorage('gm.user', JSON.stringify(user));
    set({ token, user });
  },

  clearSession: () => {
    writeStorage('gm.token', null);
    writeStorage('gm.user', null);
    set({ token: null, user: null, aoiItems: [], aoiStatus: 'idle', aoiError: null, aoiId: null, jobId: null });
  },

  setAdminToken: (token) => {
    writeStorage('gm.adminToken', token);
    set({ adminToken: token });
  },

  toggleTheme: () => {
    const next: Theme = get().theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    writeStorage('gm.theme', next);
    set({ theme: next });
  },

  setAoiId: (id) => set({ aoiId: id }),
  setSeason: (season) => set({ season }),

  loadAoi: async () => {
    const token = get().token;
    if (!token) return;
    set({ aoiStatus: 'loading', aoiError: null });
    try {
      const res = await fetchAoi(token);
      set({ aoiItems: res.items, aoiStatus: 'ready' });
    } catch (err) {
      set({
        aoiStatus: 'error',
        aoiError: err instanceof Error ? err.message : 'Gagal memuat daftar AOI.',
      });
    }
  },

  toggleLayer: (id) =>
    set((state) => ({
      activeLayers: state.activeLayers.includes(id)
        ? state.activeLayers.filter((layer) => layer !== id)
        : [...state.activeLayers, id],
    })),

  setFuzzing: (value) => set({ fuzzing: value }),
  setMapPanelOpen: (value) => set({ mapPanelOpen: value }),
  setJobId: (id) => set({ jobId: id }),
}));
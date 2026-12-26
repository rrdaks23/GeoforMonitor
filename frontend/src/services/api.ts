const BASE = '/api/v1';

export interface GateUser {
  nama: string;
  peran: string;
}

export interface GateResponse {
  token: string;
  user: GateUser;
}

export interface AdminLoginResponse {
  admin_token: string;
}

export interface AllowlistRow {
  id: string | number;
  nama: string;
  peran: string;
  kode: string;
  status_aktif: boolean;
  created_at: string;
}

export interface AllowlistPage {
  items: AllowlistRow[];
  total: number;
}

export interface CsvImportError {
  row: number;
  reason: string;
}

export interface CsvImportResult {
  inserted: number;
  skipped: number;
  errors: CsvImportError[];
}

export interface AccessLogRow {
  id: string | number;
  kode_ref: string;
  nama_snapshot: string;
  peran_snapshot: string;
  status: string;
  session_id: string;
  user_agent: string;
  accessed_at: string;
}

export interface AccessLogPage {
  items: AccessLogRow[];
}

export interface AoiItem {
  id: string | number;
  nama: string;
  skala: string;
  srid_metric: number;
  luas_ha: number;
  is_sample_data: boolean;
  centroid: [number, number];
  bbox: [number, number, number, number];
}

export interface AoiListResponse {
  items: AoiItem[];
}

export type AoiGeometry =
  | { type: 'Polygon'; coordinates: number[][][] }
  | { type: 'MultiPolygon'; coordinates: number[][][][] };

export interface AoiFeature {
  type: 'Feature';
  geometry: AoiGeometry;
  properties: { nama: string; skala: string };
}

export interface JobStatus {
  job_id: string;
  state: string;
  progress: number;
  error_code: string | null;
  result_url: string | null;
}

export type TileLayer = 'aoi' | 'rivers' | 'roads' | 'pressure_features' | 'biodiversity';

export const PIPELINE_ERROR_MESSAGES: Record<string, string> = {
  ERROR_API:
    'Kegagalan API sumber data di sisi server. Ini bukan kondisi "tanpa data" — periksa konektivitas penyedia atau coba lagi nanti.',
  CLOUD_COVERED:
    'Area tertutup awan pada tanggal akuisisi. Pilih tanggal lain atau gunakan komposit multi-tanggal.',
  NO_DATA: 'Tidak ada cakupan data untuk AOI dan rentang tanggal yang dipilih.',
  INVALID_CRS: 'CRS tidak valid. Geometri unggahan harus EPSG:4326 (longitude/latitude).',
  TOPOLOGY_ERROR:
    'Geometri tidak valid secara topologi (self-intersection atau ring tidak tertutup). Perbaiki geometri sebelum mengunggah.',
};

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: string | null;

  constructor(status: number, message: string, errorCode: string | null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  let detail = `Permintaan gagal (HTTP ${res.status}).`;
  let errorCode: string | null = null;
  try {
    const body: unknown = await res.json();
    if (body !== null && typeof body === 'object') {
      const rec = body as Record<string, unknown>;
      if (typeof rec.detail === 'string') detail = rec.detail;
      if (typeof rec.error_code === 'string') errorCode = rec.error_code;
    }
  } catch {
    // respons bukan JSON; pertahankan pesan generik HTTP
  }
  return new ApiError(res.status, detail, errorCode);
}

async function request<T>(path: string, init: RequestInit, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body !== undefined && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as T;
}

export function gateLogin(kode: string): Promise<GateResponse> {
  return request<GateResponse>('/auth/gate', { method: 'POST', body: JSON.stringify({ kode }) });
}

export function adminLogin(passphrase: string): Promise<AdminLoginResponse> {
  return request<AdminLoginResponse>('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ passphrase }),
  });
}

export function fetchAllowlist(
  adminToken: string,
  limit = 50,
  offset = 0,
): Promise<AllowlistPage> {
  return request<AllowlistPage>(
    `/admin/allowlist?limit=${limit}&offset=${offset}`,
    { method: 'GET' },
    adminToken,
  );
}

export function createAllowlistRow(
  adminToken: string,
  payload: { nama: string; peran: string; kode: string },
): Promise<AllowlistRow> {
  return request<AllowlistRow>(
    '/admin/allowlist',
    { method: 'POST', body: JSON.stringify(payload) },
    adminToken,
  );
}

export function importAllowlistCsv(adminToken: string, file: File): Promise<CsvImportResult> {
  const form = new FormData();
  form.append('file', file);
  return request<CsvImportResult>(
    '/admin/allowlist/import-csv',
    { method: 'POST', body: form },
    adminToken,
  );
}

export function revokeAllowlistRow(adminToken: string, id: string | number): Promise<AllowlistRow> {
  return request<AllowlistRow>(
    `/admin/allowlist/${id}/revoke`,
    { method: 'PATCH' },
    adminToken,
  );
}

export function fetchAccessLogs(
  adminToken: string,
  status: string,
  limit = 100,
): Promise<AccessLogPage> {
  const statusParam = status ? `&status=${encodeURIComponent(status)}` : '';
  return request<AccessLogPage>(
    `/admin/logs?limit=${limit}${statusParam}`,
    { method: 'GET' },
    adminToken,
  );
}

export function fetchAoi(token: string): Promise<AoiListResponse> {
  return request<AoiListResponse>('/aoi', { method: 'GET' }, token);
}

export function createAoi(token: string, feature: AoiFeature): Promise<AoiItem> {
  return request<AoiItem>('/aoi', { method: 'POST', body: JSON.stringify(feature) }, token);
}

export function fetchJob(token: string, jobId: string): Promise<JobStatus> {
  return request<JobStatus>(`/jobs/${encodeURIComponent(jobId)}`, { method: 'GET' }, token);
}

export function tileUrlTemplate(layer: TileLayer, fuzz: boolean): string {
  return `${BASE}/tiles/${layer}/{z}/{x}/{y}.mvt?fuzz=${fuzz ? 'true' : 'false'}`;
}
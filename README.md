# Geoforest_Monitoring

Platform Web GIS untuk pemantauan tutupan hutan, hidrologi DAS, biodiversitas, dan
*screening* tekanan antropogenik pada lanskap geothermal. Skala awal: **1 sub-DAS**
(puluhan hingga ~100+ km²).

> **Wordmark:** `Geoforest_Monitoring` — satu-satunya brand yang tampil di UI, cover
> laporan, dan email notifikasi. Nama perusahaan/plant tidak pernah ditampilkan.
> Nama repositori GitHub (`GeoforMonitor`) dipertahankan apa adanya.

## Status implementasi

Repositori ini dibangun sebagai **vertical slice** bertahap sesuai `AGENTS.md`.

| Fase | Cakupan | Status |
| :--- | :--- | :--- |
| 1 | Fondasi monorepo, Docker Compose, gate `KODE` + email, `/admin` passphrase, Alembic PostGIS, CI | Ada di PR ini |
| 2 | Shell 6 hub, MapLibre GL JS + MVT PostGIS, seed `DATA_CONTOH`, dedup GBIF/iNaturalist, validasi CRS & topologi | Ada di PR ini (sebagian) |
| 3 | Proximity engine 3-tier, `rule_profiles`, facts endpoint ECharts/Matplotlib, PDF WeasyPrint Profil A | Belum — fase berikutnya |
| 4 | What-If Sandbox, `field_measurements` (BYOM), Profil B/C, AI/RAG draft + fallback | Belum |

Hub yang belum punya endpoint menampilkan **empty state jujur** yang menyebut nama
kapabilitas dan fase yang akan mengirimkannya. Tidak ada angka placeholder, tidak ada
tombol mati yang berpura-pura berfungsi.

## Arsitektur (Strategy A — Docker Compose lokal)

PC lab (RAM ≥ 8 GB, SSD) menjalankan Docker Compose pada satu jaringan internal tertutup.
**Hanya `nginx`** yang diekspos, dibound ke `127.0.0.1:8080`, lalu diteruskan oleh
**Tailscale Funnel** (HTTPS otomatis, tanpa domain kustom). Google Colab tidak dipakai.

```
nginx ──/──────────► frontend (React + Vite statis)
      ──/api/──────► api (FastAPI)
      ──/titiler/──► titiler (COG)

internal: db (PostgreSQL + PostGIS), redis, minio, worker (Celery)
```

`worker` adalah satu container dengan tiga antrean logis: `light` (concurrency 2),
`spatial` (concurrency 1), `report` (concurrency 1).

## Menjalankan secara lokal

Prasyarat: Docker + Docker Compose v2, dan Tailscale bila ingin akses publik.

```bash
cp .env.example .env      # lalu ganti SEMUA nilai change_me_*
docker compose up --build
```

- Aplikasi: <http://127.0.0.1:8080>
- API: <http://127.0.0.1:8080/api/v1>
- Health: <http://127.0.0.1:8080/health>

Skema PostGIS diterapkan otomatis oleh `alembic upgrade head` saat service `api` start.

**Email notifikasi:** dengan `APP_ENV=prototype` (nilai bawaan `.env.example`), alert akses
hanya ditulis ke log container `api` dan tidak dikirim. Set `APP_ENV=production` plus
`SMTP_*` dan `OWNER_NOTIFY_EMAIL` yang valid untuk pengiriman SMTP sungguhan. Subject yang
dikirim: `[Geoforest_Monitoring] New Access — {Nama} ({Peran})`.

Untuk mengekspos lewat Tailscale Funnel, arahkan funnel ke port nginx saja:

```bash
tailscale funnel --bg 8080
```

### Data contoh (`DATA_CONTOH`)

Semua berkas di `seeds/` adalah **sintetis** dan wajib membawa `is_sample_data = true`.
Lihat `seeds/README.md`. Impor allowlist contoh lewat halaman **Administrasi**
(`POST /api/v1/admin/allowlist/import-csv`), lalu masuk dengan salah satu `KODE` contoh.

## Pengembangan

Backend (tanpa basis data untuk unit test):

```bash
cd backend
pip install -e ".[dev]" ruff
ruff check .
pytest -q
```

Frontend:

```bash
cd frontend
npm install
npm run lint
npm run typecheck
npm run build
```

`package-lock.json` belum di-commit karena mesin penyusun PR ini tidak memiliki Node.
Jalankan `npm install` sekali di mesin ber-Node lalu commit lockfile-nya; setelah itu CI
bisa dipindah ke `npm ci`.

## Dokumen otoritatif

| Berkas | Cakupan |
| :--- | :--- |
| `AGENTS.md` | Identitas proyek, guardrail ilmiah/rekayasa, scope fence MVP, urutan fase + DoD |
| `docs/master-technical-blueprint-v2.md` | Arsitektur, skema PostGIS, kontrak REST, pipeline, CI/CD, roadmap Tier 1–3 |
| `docs/frontend-print-blueprint-v2.md` | UI/UX, 6 hub, tema 4 pilar, aturan MapLibre & ECharts, template PDF Nasional/Internasional |
| `docs/design-tokens.json` | Token warna, tipografi, radii, dimensi layout, breakpoint |

## Guardrail yang tidak bisa ditawar

- Setiap jarak, luas, buffer, dan densitas dihitung pada **CRS terproyeksi (meter)** —
  tidak pernah pada derajat `EPSG:4326`.
- Kedekatan spasial adalah **indikator screening awal**, bukan bukti kausalitas.
- Tanpa uji lapangan, statusnya `Belum Ada Uji Lapangan`. Tanpa penilaian ahli,
  HCV 1–4 berlabel `Preliminary HCV Screening`; HCV 5–6 slot partisipatif manual.
- Batas konsesi/well pad/pipa/jalan operasional tidak pernah ditebak atau dikarang.
- Ambang aturan yang lebih halus dari resolusi DEM/citra wajib memicu peringatan
  ketidakpastian resolusi.
- `ERROR_API`, `CLOUD_COVERED`, dan `NO_DATA` dibedakan secara eksplisit — tidak ada
  hasil kosong yang diam-diam menutupi kegagalan.
- *Spatial fuzzing* dipaksakan di SQL PostGIS untuk rekord sensitif dan edisi laporan
  eksternal, bukan hanya di UI.
- Semua rahasia dari environment (`.env`, di-gitignore). Hanya `.env.example` yang di-commit.
- PDF WeasyPrint selalu memaksa kanvas terang meski browser dalam Dark Mode.

## Lisensi & disclaimer

Ambang regulasi pada `rule_profiles` harus selalu diverifikasi ulang terhadap hukum
nasional yang berlaku, RTRW setempat, dan AMDAL/RKL-RPL spesifik lokasi.
# Geoforest_Monitoring v2.0 — Master Technical Blueprint

> **Document Role:** Complete, agent-neutral technical specification for automated repository generation and human engineering review.
> **Paired Documents:** `AGENTS.md` (rules & phases), `docs/frontend-print-blueprint-v2.md` (UI/UX & print templates), `docs/design-tokens.json` (exact visual tokens).
> **Brand:** The product wordmark is **`Geoforest_Monitoring`**. It is the only brand shown in the UI, on report covers, and in alert emails.

---

## 1. Architecture Overview (Strategy A — Local Docker Compose)

- **Hosting:** Local lab PC (minimum 8 GB RAM, SSD storage) running **Docker Compose** on a single closed internal network.
- **Public Exposure:** **Tailscale Funnel** (automatic HTTPS, no custom domain) forwarding **only** the `nginx` reverse proxy port.
- **Explicitly Excluded:** Google Colab is **not** used anywhere in this architecture. Heavy satellite image compositing/classification is delegated to the **Google Earth Engine (GEE) Python API** (research quota), while vector/DEM/PDF jobs run in an internal Celery worker with controlled concurrency.

### 1.1 Internal Service Topology

| Service | Image / Runtime | Exposed Externally? | Responsibility |
| :--- | :--- | :--- | :--- |
| `nginx` | Nginx Alpine | **Yes** (via Tailscale Funnel) | Single reverse proxy: `/` → frontend static build, `/api/` → `api`, `/titiler/` → `titiler` |
| `frontend` | React + Vite (static) | Via `nginx` | SPA with 6 navigation hubs, MapLibre GL JS, Apache ECharts |
| `api` | FastAPI (Python) | Via `nginx` | REST API (`/api/v1`), access gate, PostGIS `ST_AsMVT`, job dispatch |
| `worker` | Celery (Python) | No (internal) | 1 container with 3 logical queues: `light`, `spatial` (`concurrency=1`), `report` (`concurrency=1`) |
| `db` | PostgreSQL + PostGIS | No (internal) | Spatial DB, materialized views, MVT generation, access & audit logs |
| `redis` | Redis Alpine | No (internal) | Celery message broker & short-lived cache |
| `minio` | MinIO (S3-compatible) | No (internal) | Persistent storage for COGs, raw uploads, field photos, PDF archives |
| `titiler` | TiTiler | Via `nginx` (scoped) | Dynamic raster tile server reading COG assets with overviews from MinIO |

### 1.2 Target Monorepo Structure

```text
geoforest_monitoring/
├── AGENTS.md
├── .env.example
├── .gitignore
├── docker-compose.yml
├── .github/
│   └── workflows/
│       └── ci.yml
├── docs/
│   ├── master-technical-blueprint-v2.md
│   ├── frontend-print-blueprint-v2.md
│   └── design-tokens.json
├── infra/
│   ├── nginx/
│   │   └── default.conf
│   └── scripts/
│       └── backup_restore.sh
├── seeds/
│   ├── README.md                        # Marks all seed files as DATA_CONTOH
│   ├── sample_allowlist.csv
│   ├── sample_aoi_sub_das.geojson
│   └── sample_biodiversity_gbif_inat.csv
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── alembic.ini
│   ├── alembic/
│   │   └── versions/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/
│   │   │   ├── config.py                # Pydantic BaseSettings from .env
│   │   │   ├── security.py              # Session tokens + /admin passphrase check
│   │   │   ├── mail.py                  # Generic SMTP alert sender (throttled)
│   │   │   ├── s3.py                    # MinIO / S3-compatible client
│   │   │   └── gee.py                   # GEE client with chunking, retry, hash cache
│   │   ├── db/
│   │   │   ├── session.py
│   │   │   ├── models/                  # SQLAlchemy + GeoAlchemy2 models
│   │   │   ├── schemas/                 # Pydantic request/response schemas
│   │   │   └── queries/
│   │   │       └── mvt.py               # PostGIS ST_AsMVT queries + fuzzing
│   │   ├── api/v1/
│   │   │   ├── router.py
│   │   │   ├── auth.py                  # /auth/gate
│   │   │   ├── admin.py                 # /admin/* (passphrase-protected)
│   │   │   ├── aoi.py
│   │   │   ├── tiles.py
│   │   │   ├── layers.py
│   │   │   ├── lulc.py
│   │   │   ├── biodiversity.py
│   │   │   ├── proximity.py
│   │   │   ├── field.py
│   │   │   ├── analytics.py
│   │   │   ├── reports.py
│   │   │   ├── ai.py
│   │   │   └── jobs.py
│   │   ├── services/
│   │   │   ├── crosswalk.py
│   │   │   ├── dedup.py                 # 4-stage GBIF + iNaturalist deduplication
│   │   │   ├── hydrology.py             # Pre-computed DEM sink-fill & flow-path
│   │   │   ├── scoring.py               # 3-tier proximity & screening score
│   │   │   ├── rules.py                 # rule_profiles evaluator + res warnings
│   │   │   ├── charts.py                # Unified JSON facts + Matplotlib SVG
│   │   │   ├── ai_draft.py              # Facts -> rule-based -> RAG -> LLM (with fallback)
│   │   │   └── pdf_builder.py           # WeasyPrint adaptive PDF (A/B/C, National/Intl)
│   │   ├── workers/
│   │   │   ├── celery_app.py            # Queues: light, spatial, report
│   │   │   └── tasks.py
│   │   └── templates/reports/
│   │       ├── base_print.html
│   │       ├── national/                # RKL-RPL / AMDAL-style layout (Profiles A/B/C)
│   │       └── international/           # IFC EHS / ESIA-style layout (Profiles A/B/C)
│   └── tests/
│       ├── test_auth_gate.py
│       ├── test_crs_projected.py
│       ├── test_dedup.py
│       ├── test_scoring.py
│       └── test_pdf_fallback.py
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── styles/tokens.css
        ├── components/
        │   ├── layout/                  # Shell (6 hubs), JobDrawer, AccessGate
        │   ├── map/                     # MapLibreCanvas, LayerSwitcher, SwipeSlider, TerraDrawTool
        │   ├── charts/                  # EChartsWrapper, EmptyStateValidator
        │   └── common/                  # StatusBadge, KpiCard, ResolutionWarning
        ├── pages/
        │   ├── DashboardPage.tsx
        │   ├── ExploreMapPage.tsx
        │   ├── AnalysisLabPage.tsx
        │   ├── ReportsPage.tsx
        │   ├── CatalogPage.tsx
        │   └── AdminPage.tsx
        ├── services/api.ts
        └── store/useAppStore.ts
```

---

## 2. Access Control & Email Notification

### 2.1 Visitor Gate (1-Column `KODE`)
- Visitors enter a **single input field**: `KODE` (NIM, NIP, or NRP).
- Verified server-side against `access_allowlist` where `kode = :input AND status_aktif = true`.
- Every attempt (valid or invalid) is logged in `access_logs`.
- **Automatic Email Alert:** Sent via generic SMTP (`.env`, compatible with Gmail App Password or transactional SMTP) to `OWNER_NOTIFY_EMAIL`:
  - **Throttling:** Maximum **1 email per new session** to avoid spam; repeated failed attempts are rate-limited and summarized.
  - **Subject:** `[Geoforest_Monitoring] New Access — {Nama} ({Peran})`
  - **Body fields:** `Nama`, `Peran`, `KODE`, `Timestamp (WIB)`, `Status (SUCCESS/DENIED)`, `Session ID`, and compact `User-Agent`.

### 2.2 Admin Panel Access (`/admin`)
- The `/admin` route (managing `access_allowlist`, CSV import, revoke, `access_logs`, `rule_profiles`, and `feature_flags`) is protected by a **separate `ADMIN_PASSPHRASE`** defined in `.env`.
- Do **not** grant `/admin` write privileges solely from entering a visitor `KODE`.

---

## 3. Conceptual & Declarative PostGIS Schema

Enable extension: `CREATE EXTENSION IF NOT EXISTS postgis;`

### 3.1 Access & Audit Tables
```sql
CREATE TABLE access_allowlist (
    id              SERIAL PRIMARY KEY,
    nama            TEXT NOT NULL,
    peran           TEXT NOT NULL,
    kode            TEXT NOT NULL UNIQUE,
    status_aktif    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE access_logs (
    id              BIGSERIAL PRIMARY KEY,
    kode_ref        TEXT,
    nama_snapshot   TEXT,
    peran_snapshot  TEXT,
    status          TEXT NOT NULL CHECK (status IN ('SUCCESS', 'DENIED')),
    session_id      TEXT,
    user_agent      TEXT,
    accessed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.2 Spatial Reference, AOI & Land Cover Tables
- `aoi_boundaries`: `id (UUID PK)`, `nama (TEXT)`, `skala (TEXT: sub_das|blok|custom)`, `srid_metric (INT NOT NULL)`, `luas_ha (DOUBLE PRECISION)`, `sumber (TEXT)`, `is_baseline (BOOLEAN)`, `is_sample_data (BOOLEAN DEFAULT FALSE)`, `geom (geometry(MultiPolygon, 4326))`.
- `watersheds`, `rivers`, `roads`, `protected_areas`: reference geometries with `river_order`, `is_embanked`, `kawasan_status`, `source_name`, `valid_from`, `valid_to`, `geom`.
- `classification_runs`: `id (UUID PK)`, `aoi_id (UUID FK)`, `metode (online|manual|supervised|unsupervised)`, `sumber_citra (TEXT)`, `periode_mulai (DATE)`, `periode_selesai (DATE)`, `crosswalk_id (TEXT)`, `mmu_ha (DOUBLE PRECISION)`, `overall_accuracy (DOUBLE PRECISION)`, `confusion_matrix_json (JSONB)`, `cog_s3_uri (TEXT)`, `status (draft|baseline)`, `created_at (TIMESTAMPTZ)`.

### 3.3 Pressures, Receptors, Rules & Biodiversity
- `pressure_features`: `id (UUID PK)`, `kategori (geothermal_infra|village_building|secondary_informal|other)`, `sub_tipe (TEXT)`, `status_operasional (planned|construction|active|inactive)`, `tipe_permukaan (impervious|bare_soil|vegetated)`, `mitigasi_json (JSONB)`, `verification_status (official_verified|field_surveyed|indicative_unverified)`, `valid_from (DATE)`, `valid_to (DATE)`, `is_sensitive (BOOLEAN DEFAULT FALSE)`, `geom (geometry(Geometry, 4326))`.
- `sensitive_receptors`: `id (UUID PK)`, `tipe (mata_air|water_intake|riparian|recharge_zone|core_habitat)`, `kelas_kerentanan (INT CHECK 1..5)`, `verification_status (TEXT)`, `geom (geometry(Geometry, 4326))`.
- `biodiversity_records`: `id (UUID PK)`, `canonical_key (TEXT UNIQUE)`, `scientific_name (TEXT)`, `taxon_family (TEXT)`, `iucn_status (TEXT)`, `observed_at (DATE)`, `coord_uncertainty_m (DOUBLE PRECISION)`, `evidence_tier (field|research_grade|casual)`, `sources_json (JSONB)`, `is_sensitive (BOOLEAN DEFAULT FALSE)`, `geom (geometry(Point, 4326))`, `geom_fuzzy (geometry(Point, 4326))`.
- `rule_profiles`: `id (UUID PK)`, `profile_code (id_national|intl_benchmark|strictest)`, `versi (TEXT)`, `sumber_regulasi (TEXT)`, `is_default (BOOLEAN)`.
- `proximity_rules`: `id (UUID PK)`, `rule_profile_id (UUID FK)`, `tipe_interaksi (TEXT)`, `buffer_rings_m (JSONB)`, `bobot_tekanan (DOUBLE PRECISION)`, `faktor_mitigasi_max (DOUBLE PRECISION)`.
- `hcv_criteria`: `id (UUID PK)`, `kode_hcv (HCV1..HCV6)`, `mode (auto_screening|manual_participatory)`, `status_penilaian (indikasi|terverifikasi|belum_dinilai)`, `notes (TEXT)`.
- `field_measurements`: `id (UUID PK)`, `receptor_id (UUID FK NULL)`, `parameter_name (TEXT)`, `nilai (DOUBLE PRECISION)`, `satuan (TEXT)`, `ambang_nasional (DOUBLE PRECISION NULL)`, `ambang_intl (DOUBLE PRECISION NULL)`, `tanggal_uji (DATE)`, `metode_lab (TEXT)`, `is_sample_data (BOOLEAN DEFAULT FALSE)`, `geom (geometry(Point, 4326))`.

### 3.4 Runs, Assessments & Scenarios
- `proximity_assessments`: `id (BIGSERIAL PK)`, `run_id (UUID FK)`, `pressure_id (UUID FK)`, `receptor_id (UUID FK)`, `metode_jarak (euclidean|cost_distance|flow_path)`, `jarak_m (DOUBLE PRECISION)`, `is_upslope (BOOLEAN)`, `skor_indikatif (DOUBLE PRECISION)`, `confidence_badge (TEXT)`, `resolution_warning (TEXT NULL)`.
- `analysis_run_manifest`: `id (UUID PK)`, `idempotency_hash (TEXT UNIQUE)`, `aoi_id (UUID FK)`, `source_selector_json (JSONB)`, `rule_profile_id (UUID FK)`, `time_window_json (JSONB)`, `priority_mode (TEXT)`, `report_profile (A|B|C)`, `created_at (TIMESTAMPTZ)`.
- `backcasting_scenarios` (**MVP: simple gap table only**): `id (UUID PK)`, `nama (TEXT)`, `tahun_baseline (INT)`, `tahun_target (INT)`, `target_json (JSONB)`, `hasil_gap_json (JSONB)`.

---

## 4. REST API Contract (`/api/v1`)

| Method | Endpoint | Request Payload / Query | Response Summary |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/gate` | `{ "kode": "string" }` | `200 { "token", "user": { "nama", "peran" } }` or `401 { "detail": "KODE not found or inactive" }` |
| `POST` | `/admin/login` | `{ "passphrase": "string" }` | `200 { "admin_token" }` verified against `ADMIN_PASSPHRASE` |
| `GET/POST` | `/admin/allowlist` | CRUD rows `{ "nama", "peran", "kode" }` | Paginated list or created row |
| `POST` | `/admin/allowlist/import-csv` | Multipart CSV (`ID,Nama,Peran,KODE`) | Summary `{ "inserted", "skipped", "errors" }` |
| `PATCH` | `/admin/allowlist/{id}/revoke` | — | Sets `status_aktif = false` |
| `GET` | `/admin/logs` | `?status=&limit=100` | Audit trail from `access_logs` |
| `GET/POST` | `/aoi` | GeoJSON Polygon or list | Registered AOIs + `srid_metric` |
| `GET` | `/tiles/{layer}/{z}/{x}/{y}.mvt` | Query `fuzz=true|false` | Binary Mapbox Vector Tile (`application/vnd.mapbox-vector-tile`) |
| `POST` | `/layers/upload` | Multipart (`.geojson`, `.zip`, `.tif`, `.gpkg`) + `track` (`verified`\|`indicative`) | Validation report + queued job ID |
| `POST` | `/lulc/run` | `{ "aoi_id", "mode", "time_window", "crosswalk_id" }` | `202 { "job_id", "queue": "spatial" }` |
| `POST` | `/biodiversity/sync` | `{ "aoi_id", "sources": ["gbif", "inat"] }` | `202 { "job_id", "queue": "light" }` |
| `POST` | `/proximity/run` | `{ "aoi_id", "rule_profile_code", "source_selector" }` | `202 { "job_id", "queue": "spatial" }` |
| `POST` | `/priority/what-if` | `{ "run_id", "weights": {...} }` | Synchronous recomputed scores + sensitivity tornado JSON |
| `GET/POST` | `/field/measurements` | `{ "parameter_name", "nilai", "satuan", ... }` | Stored BYOM field measurement rows |
| `GET` | `/analytics/charts/{run_id}` | — | **Single deterministic JSON facts payload** for ECharts & Matplotlib |
| `POST` | `/reports/export` | `{ "run_id", "profile": "A\|B\|C", "variant": "national\|international", "edition": "internal\|external" }` | `202 { "job_id", "queue": "report" }` |
| `POST` | `/ai/draft-recommendation` | `{ "run_id", "language": "id\|en" }` | `{ "status": "DRAFT_REQUIRES_HUMAN_REVIEW", "mode": "llm\|rule_based_fallback", "content" }` |
| `GET` | `/jobs/{job_id}` | — | `{ "job_id", "state", "progress", "error_code", "result_url" }` |

Standard `error_code` enum for data pipelines: `ERROR_API`, `CLOUD_COVERED`, `NO_DATA`, `INVALID_CRS`, `TOPOLOGY_ERROR`.

---

## 5. Core Analytical Pipelines

### 5.1 Data Source Selector & Remote-Only Screening
Each parameter (`lulc`, `dem`, `pressures`, `biodiversity`, `vegetation_radar`, `water_quality`, `hcv`) supports:
- `online_only`
- `field_verified_only`
- `hybrid_merged` (verified overrides online on overlap; online fills gaps)

When field data is empty, the system runs in **Remote-Only Screening Mode** (free GEE Sentinel-1 SAR + Sentinel-2/Landsat + DEM + GBIF/iNaturalist) to output prioritized **ground-check coordinates**.

### 5.2 4-Stage Biodiversity Deduplication (`services/dedup.py`)
1. **Cross-Index ID Match:** Deduplicate iNaturalist *Research Grade* observations that are re-indexed in GBIF using original publisher IDs.
2. **Spatio-Temporal & Taxonomic Match:** Normalize scientific name synonyms; merge same/near-date records within coordinate tolerance into 1 canonical record while retaining provenance in `sources_json`.
3. **Evidence Tiering:** Assign `field` > `research_grade` > `casual` without silently discarding records.
4. **Bias & Privacy:** Compute distance-to-road sampling bias metrics and populate `geom_fuzzy` (coarse grid) for sensitive species.

### 5.3 3-Tier Proximity & Screening Score (`services/scoring.py`)
1. **Multi-Ring Euclidean Buffer** (projected meters).
2. **Slope & Resistance Cost-Distance** (DEM slope + LULC resistance).
3. **Hydrologic Flow-Path Proximity** (pre-computed once per DEM/AOI via `WhiteboxTools`/`PySheds` sink-fill & flow direction; flags `is_upslope = true` features connected to receptors).

Formula:
```text
indicative_score = pressure_weight * proximity_factor * receptor_vulnerability * (1 - verified_mitigation_factor)
```
Where `verified_mitigation_factor` ranges from `0.0` to a configurable cap (e.g., `0.6`).

### 5.4 Dual Regulatory Rule Profiles (`rule_profiles`)
- `profile_id_national`: Permen PUPR 28/PRT/M/2015, Keppres 32/1990 (200 m spring zone), PP 22/2021, Kepmen LH 48/1996, AMDAL/RKL-RPL.
- `profile_intl_benchmark`: IFC EHS Geothermal & General, IFC PS6, HCV/NKT, IUCN/KBA, WHO.
- `profile_strictest` *(default)*: Selects the widest buffer / strictest threshold from both profiles.
- *Disclaimer required in UI & PDF:* Regulatory thresholds must always be re-verified against current national law, local RTRW, and site-specific AMDAL/RKL-RPL.

---

## 6. Synthetic Seed Data (`seeds/`)

All seed files **must** carry `is_sample_data = true` and a visible **`DATA_CONTOH`** note:
- `seeds/sample_allowlist.csv`: 3 sample rows (`ID,Nama,Peran,KODE`) for testing valid/invalid gate access.
- `seeds/sample_aoi_sub_das.geojson`: 1 simplified synthetic sub-watershed polygon in projected meter-compatible extent.
- `seeds/sample_biodiversity_gbif_inat.csv`: ~20 sample records including intentional cross-index duplicates to verify `test_dedup.py`.

---

## 7. `.env.example` & CI/CD

```ini
APP_ENV=prototype
POSTGRES_USER=geoforest
POSTGRES_PASSWORD=change_me_strong_password
POSTGRES_DB=geoforest_monitoring_db
DATABASE_URL=postgresql+psycopg://geoforest:change_me_strong_password@db:5432/geoforest_monitoring_db
REDIS_URL=redis://redis:6379/0

S3_ENDPOINT_URL=http://minio:9000
S3_ACCESS_KEY=minio_admin
S3_SECRET_KEY=change_me_minio_secret
S3_BUCKET_NAME=geoforest-monitoring-assets

ADMIN_PASSPHRASE=change_me_admin_passphrase
SESSION_SECRET_KEY=change_me_session_secret

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=sender@example.com
SMTP_PASSWORD=change_me_app_password
OWNER_NOTIFY_EMAIL=owner@example.com

GEE_SERVICE_ACCOUNT=
GEE_PRIVATE_KEY_PATH=/secrets/gee-key.json
LLM_API_KEY=
LLM_PROVIDER=low_cost_api

ENABLE_BACKCASTING=false
ENABLE_EXTERNAL_URLS=true
```

**`.github/workflows/ci.yml`:** Run on push/PR to `main` — Ruff lint & Pytest for `backend/`; ESLint, TypeScript check (`tsc --noEmit`), and Vite build for `frontend/`. The test suite grows with each phase: `test_auth_gate`, `test_crs_projected`, `test_dedup` land in Phase 1–2; `test_scoring` and `test_pdf_fallback` land in Phase 3.

---

## 8. Tiered Scalability Matrix (Tier 1 MVP → Tier 3 Enterprise)

| Layer | Tier 1: Free / Research MVP *(Implement Now)* | Tier 2: Paid / Operational *(Design Hooks Only)* | Tier 3: Advanced / Enterprise *(Do Not Implement in MVP)* |
| :--- | :--- | :--- | :--- |
| **Hosting** | Lab PC (≥ 8 GB RAM), Docker Compose, Tailscale Funnel | Managed Cloud, separated Celery workers, managed PostGIS, S3, CDN | Multi-node auto-scaling, HA, DR, GPU cluster |
| **Maps & GIS** | MapLibre GL JS (2D default) + PostGIS `ST_AsMVT` + TiTiler | Rust tile server (`Martin`) sidecar + high-res commercial basemaps | Rust/Python extensions, browser WASM, 3D digital twin |
| **Data & Sensors** | GEE research quota, GBIF/iNat, manual GeoPackage/CSV/ODK file import | Two-way ODK/KoboToolbox API sync, full STAC catalog | Real-time IoT (discharge, TSS, H₂S), drone/LiDAR, daily SAR |
| **Modeling** | 4-mode LULC, 3-tier proximity (pre-computed DEM), What-If | Automated hindcasting, full backcasting, erosion/carbon models | Dynamic physics simulation, deep learning detection, ESG automation |
| **Security** | 1-col `KODE` gate + email alerts; `/admin` passphrase | Email+MFA / corporate SSO, strict RBAC, full PostGIS fuzzing | Private VPC / zero-trust, on-premise air-gapped option |
| **AI & Reports** | Low-cost LLM API + rule-based fallback, WeasyPrint Profile A (B/C basic) | Full scheduled Profiles A/B/C, proactive threshold alerting | On-premise private LLM, multi-document AMDAL RAG |
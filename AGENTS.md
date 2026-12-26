# AGENTS.md — Geoforest_Monitoring v2.0

> **Purpose:** Root-level instruction file for AI coding agents (Claude Code, OpenAI Codex, Antigravity, Qoder, etc.). Read this file first before generating, modifying, or refactoring any code in this repository.

## 1. Project Identity & Scope

- **Project Name:** `Geoforest_Monitoring` (v2.0)
- **Domain:** Web GIS platform for monitoring forest cover, watershed (DAS) hydrology, biodiversity, and anthropogenic pressure screening in geothermal landscapes.
- **Initial Study Scale:** 1 sub-watershed (`1 sub-DAS`, tens to ~100+ km²).
- **Contextual Reference:** Geothermal landscapes such as PLTP Awibengkok may be referenced inside technical documentation as a sub-watershed study context only. **Never** display company/plant names on public covers, headers, or UI branding—use only the wordmark **Geoforest_Monitoring**.
- **Deployment Target (MVP / Tier 1):** **Strategy A** — Local lab PC (RAM ≥ 8 GB, SSD) running **Docker Compose**, exposed via **Tailscale Funnel** (no custom domain). **Google Colab is explicitly excluded.**

## 2. Authoritative Documentation Map

Read the relevant specification file before touching a module:

| File | Scope |
| :--- | :--- |
| `docs/master-technical-blueprint-v2.md` | Architecture, Docker Compose, PostGIS schema, REST API, Celery queues, pipelines, `rule_profiles`, access gate + email, synthetic seeds, CI/CD, Tier 1–3 roadmap |
| `docs/frontend-print-blueprint-v2.md` | UI/UX, 6 navigation hubs, Light/Dark modes, 4-pillar theme, MapLibre GL JS rules, Apache ECharts styling, responsive layout, dual PDF print templates (National & International, Profiles A/B/C) |
| `docs/design-tokens.json` | Exact hex tokens, WCAG contrast pairings, typography, radii, layout dimensions, breakpoints |

## 3. Non-Negotiable Scientific & Engineering Guardrails

1. **Strict Data Layer Separation:** Always separate `raw` (immutable), `clean` (validated), and `analytics` (derived). Never overwrite raw uploaded files or external records.
2. **Projected CRS Only for Metrics:** Every distance, area, buffer, density, and landscape metric **must** be computed in a projected CRS (meters, e.g., local UTM zone). **Never** calculate metrics in `EPSG:4326` degrees.
3. **Spatial Association ≠ Causality:** Proximity between geothermal facilities/buildings and forest/rivers is strictly a *preliminary screening indicator*, never proof of causation.
4. **Satellite Map ≠ Lab Measurement or Official HCV:**
   - Without `field_measurements` rows, display status **`No Field Test Yet` / `Belum Ada Uji Lapangan`**.
   - Without expert assessment, HCV 1–4 is labeled **`Preliminary HCV Screening`**. HCV 5–6 is strictly a manual participatory slot (`Not Assessed` if empty).
5. **No Estimated Official Boundaries:** Never fabricate or guess official concession boundaries, well pads, pipelines, or operational roads.
6. **Resolution Uncertainty Warning:** Whenever a rule threshold (e.g., 3–10 m setback) is smaller than the active DEM/imagery resolution (10–30 m), the API and UI/PDF **must** emit a resolution uncertainty warning.
7. **Distinguish Failure Modes:** Never silently return empty results on errors. Explicitly distinguish `ERROR_API`, `CLOUD_COVERED`, and `NO_DATA`.
8. **No Hardcoded Secrets:** All passwords, API keys, SMTP credentials, admin passphrase, and GEE keys **must** be loaded from environment variables (`.env`, gitignored). Commit only `.env.example`.
9. **Print-Safe Light Mode:** PDF reports rendered by WeasyPrint **must** always force a white/light canvas even when the user enables Dark Mode in the browser.

## 4. Tech Stack (Locked Defaults)

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + MapLibre GL JS + Apache ECharts + Turf.js (modular imports) + Terra Draw + Zustand.
- **Backend:** Python + FastAPI + SQLAlchemy / GeoAlchemy2 + Alembic + Celery + Redis + WeasyPrint + Matplotlib (+ Seaborn optional).
- **Spatial / Science (Tier 1):** GeoPandas, Rasterio, Shapely, PyProj, WhiteboxTools or PySheds, PyGBIF, PyLandStats, scikit-learn, statsmodels, pymannkendall, Google Earth Engine (GEE) Python API.
- **Database & Storage:** PostgreSQL + PostGIS (single instance), MinIO (S3-compatible), TiTiler (COG tiles).
- **Reverse Proxy:** Nginx (single exposed port for Tailscale Funnel).

Add a dependency only when the code you write actually uses it. The locked stack is a ceiling for the MVP, not a shopping list to install up front.

## 5. MVP Scope Fence — `DO NOT IMPLEMENT IN MVP`

Do **not** waste effort building Tier 2 or Tier 3 features during MVP implementation. Provide clean interfaces/feature flags (**design hooks only**) where noted:

- **Rust GIS (`Martin` tile server, Python Rust extensions, WebAssembly/WASM)** → `DESIGN HOOKS ONLY` (MVP uses PostGIS `ST_AsMVT`).
- **Real-time two-way ODK/KoboToolbox API sync** → `DESIGN HOOKS ONLY` (MVP supports file import: GeoPackage/GeoJSON/CSV).
- **Full predictive Backcasting model** → `DESIGN HOOKS ONLY` (MVP supports simple target vs baseline gap table).
- **IoT real-time sensors, Drone/LiDAR pipelines, Deep Learning object detection, Wind Rose weather integration** → `DO NOT IMPLEMENT IN MVP`.
- **Private/on-premise LLM, multi-node Kubernetes auto-scaling, Prometheus/Grafana stack** → `DO NOT IMPLEMENT IN MVP`.
- **PyKrige, PySAL, Xarray/RioXarray, deck.gl, Plotly.js** → `DO NOT IMPLEMENT IN MVP` (defer to Tier 2/3).
- **Dual-switch security mode / full corporate SSO/MFA** → `DO NOT IMPLEMENT IN MVP` (MVP uses 1-column `KODE` gate + separate `/admin` passphrase from `.env`).

## 6. Phased Implementation Order & Definition of Done

Build in **vertical slices**. Do not attempt to generate the entire repository in one commit.

1. **Phase 1 — Foundation, Docker Compose & Access Gate**
   - Monorepo structure, `docker-compose.yml` (db, redis, minio, titiler, api, worker, frontend, nginx), `.env.example`, Alembic PostGIS setup, CI workflow (`.github/workflows/ci.yml`).
   - 1-column `KODE` gate (`access_allowlist`: `ID`, `Nama`, `Peran`, `KODE`), `access_logs`, generic SMTP email alert (throttled 1× per new session), separate `/admin` passphrase login from `.env`.
   - *DoD:* All containers healthy; invalid `KODE` returns `401` and logs `DENIED`; valid `KODE` creates session, logs `SUCCESS`, triggers SMTP (or mock log in dev); `/admin` CRUD + CSV import works.
2. **Phase 2 — MapLibre Canvas, Seed Data & Remote-Only Data Pipelines**
   - MapLibre GL JS single canvas with PostGIS `ST_AsMVT` tiles, TiTiler COG endpoint, 6-hub shell, Light/Dark mode via `design-tokens.json`.
   - Synthetic seed fixtures clearly flagged **`DATA_CONTOH`** (1 sub-DAS polygon, sample DEM/rivers, sample GBIF/iNaturalist CSV, sample allowlist CSV).
   - Manual upload (2 tracks: `verified` vs `indicative`), 4-stage GBIF+iNaturalist deduplication, CRS validation & topology check.
   - *DoD:* Map renders MVT + COG smoothly in 2D default; zero duplicate cross-index GBIF/iNat records in test suite; uploaded geometry rejected if invalid/wrong CRS.
3. **Phase 3 — Proximity Engine, Analytics Charts & Adaptive PDF (Profile A)**
   - `rule_profiles` (`id_national`, `intl_benchmark`, `strictest`), 3-tier proximity (Euclidean, cost-distance, pre-computed DEM flow-path), transparent screening score, resolution uncertainty warnings.
   - Unified JSON facts endpoint feeding both **Apache ECharts** (web) and **Matplotlib SVG** (PDF).
   - Async WeasyPrint export for **Profile A** in both **National** and **International** print templates (with A4 landscape insert support and print-safe light styling).
   - *DoD:* Distance tests verified in meters; resolution warning triggers for `< 30 m` rules on 30 m DEM; PDF Profile A renders cleanly without blocking FastAPI.
4. **Phase 4 — What-If Sandbox, Profiles B/C & AI/RAG Drafts**
   - Interactive weight-sensitivity *What-If Sandbox* over pre-computed results, `field_measurements` (BYOM), Profiles B & C PDF templates.
   - Deterministic-facts-first AI recommendation endpoint with `rule-based` fallback when `LLM_API_KEY` is absent or failing.
   - *DoD:* Empty-state validators prevent misleading charts on low sample counts; AI endpoint works seamlessly with `LLM_API_KEY=""` via deterministic template fallback.

**Honest empty states, not fake data.** When a hub's backing endpoint does not exist yet, render an explicit empty state naming the capability and the phase that delivers it. Never ship placeholder numbers, dead buttons, or stubs that pretend to work.

## 7. Security Rules for Generated Code

- Sanitize all ZIP uploads against zip bombs and path traversal; validate CSV/text inputs against XSS before rendering inside WeasyPrint HTML templates.
- External layer URLs (WMS/WFS/WMTS/XYZ/GeoJSON) **must** be fetched client-side in the browser during MVP to prevent SSRF.
- Enforce `spatial fuzzing` in PostGIS SQL queries (never solely in React UI) whenever `is_sensitive = true` or external report editions are requested.
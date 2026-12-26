# Geoforest_Monitoring v2.0 — Frontend Design & Print Template Blueprint

> **Document Role:** Complete UI/UX, theming, responsive layout, charting, and PDF print template specification for **Geoforest_Monitoring v2.0**.
> **Exact Token Source:** Always import visual values from `docs/design-tokens.json` (do not hardcode hex values across components).

---

## 1. Visual Identity & 4-Pillar Theme

- **Brand Wordmark:** `Geoforest_Monitoring` with a simple geometric emblem. **Never** display specific plant or company names on public covers, login screens, or topbars.
- **Character:** **Modern-minimalist** with **sharp, crisp corners** (`border-radius: 2px` small / `4px` medium), `1px` borders, minimal shadows, generous whitespace.
- **Theme Polarity:** **Light mode default** with an explicit **Dark mode toggle** persisted in `localStorage`.
- **4-Pillar Color Balance:**
  - **Forest (`~35%` chrome):** Primary deep forest green (`#14532d` light / `#22c55e` dark) for navigation, primary actions, headings.
  - **Water (`~25%` active accents):** Calm river teal (`#0f766e` light / `#2dd4bf` dark) for active tabs, links, `flow-path` indicators, `Remote-Only` badges.
  - **Geothermal (`~10%` highlights):** Warm terracotta/amber (`#c2410c` light / `#fb923c` dark) for geothermal accents and priority highlights (*not* pure danger red).
  - **Community (`~30%` canvas):** Warm stone-white canvas (`#faf9f6` light / `#0c1110` dark) for approachable readability.
- **Subtle Ornaments:** Low-opacity (`4–8%`) topographic contour lines and subtle warm steam accents are permitted **only** on the `KODE` Access Gate hero panel and report headers. Keep the MapLibre canvas completely clean.

## 2. Typography & Language Rules

- **Display / Headings / KPIs:** `Plus Jakarta Sans` (700/600).
- **UI Body / Tables / Forms:** `Inter` (400/500/600).
- **Coordinates / CRS / Metrics / `KODE` / Audit IDs:** `JetBrains Mono` with `font-variant-numeric: tabular-nums`.
- **UI Language Rule:** Interface text is written in **Bahasa Indonesia** while **preserving standard English technical identifiers and acronyms**: `NDVI`, `NDMI`, `NBR`, `SAR VV/VH`, `Flow-Path`, `Cost-Distance`, `Euclidean Buffer`, `Ground Check`, `Overlay`, `Spatial Fuzzing`, `Baseline`, `Draft`, `Research Grade`, `COG`, `MVT`, `STAC`, `TSS`, `pH`, `dBA`, `H₂S`, `HCV 1–6`, `RKL-RPL`, `AMDAL`, `IFC EHS`.

## 3. Access Gate (`KODE`) Layout — Split-Screen

- **Desktop (`≥ 768px`):** Split-screen layout:
  - **Left (~58%):** 4-pillar context panel (*Hutan*, *Air*, *Geothermal*, *Masyarakat*) with subtle topographic contour SVG background, theme toggle, and `Remote-Only Siap` indicator.
  - **Right (~42%):** Minimalist card with **1 single input field** (`KODE — NIM / NIP / NRP`), primary button `Masuk ke Dashboard`, and concise notice that access is logged and triggers an email alert.
- **Mobile (`< 768px`):** Stack vertically with the **`KODE` input form on top** (visible without scrolling) and the 4-pillar context below.

## 4. Application Shell — 6 Navigation Hubs & Responsive Breakpoints

| Breakpoint | Target | Layout Behavior |
| :--- | :--- | :--- |
| `>= 1280px` | Desktop (Primary) | Fixed left sidebar (`224px`, 6 hubs), topbar (`52px`: AOI selector, season filter, Light/Dark toggle), collapsible right map panel (`310px`). |
| `768–1279px` | Small Laptop / Tablet | Sidebar collapses to icon rail (`60px`) with tooltips; chart grid reflows to 1–2 columns. |
| `< 768px` | Mobile / Field | Bottom navigation bar (4 primary + "Lainnya" drawer); map layer switcher converts to a **swipeable bottom sheet**. |

### 4.1 The 6 Navigation Hubs
1. **Dashboard:** KPI cards (Forest Area, NDVI/NDMI Trend, Ground-Check Priority Count, Unique Species), `Data Gap Heatmap`, primary ECharts time-series, shortcut to export PDF Profile A.
2. **Peta Eksplorasi:** Single **MapLibre GL JS** canvas, thematic `layer switcher`, temporal `swipe slider`, floating legend & scale bar.
3. **Laboratorium Analisis:** Step-by-step wizard for 4-mode LULC, per-parameter `Data Source Selector`, `rule_profiles` selector, `What-If Sandbox` weight sliders, floating **Job Drawer** (`light`, `spatial`, `report` queues).
4. **Laporan & Rekomendasi:** Profile selector (**A / B / C**), print template variant (**Nasional / Internasional**), edition (`Internal` / `Eksternal`), AI `Draft Rekomendasi` review pane, download archive (PDF/GeoPackage/CSV).
5. **Katalog Data:** 2-track manual upload (`verified` vs `indicative`), `field_measurements` (BYOM) input, client-side external URL connector (WMS/WFS/WMTS/XYZ/GeoJSON), metadata & license table.
6. **Administrasi:** Separate passphrase-gated `/admin` view managing `ID, Nama, Peran, KODE` (single add, CSV import, revoke), `access_logs` + email status, `rule_profiles`, and `feature_flags`.

## 5. MapLibre GL JS Optimization Rules (7 Mandatory Rules)

1. Serve dense vectors via PostGIS **`ST_AsMVT` Vector Tiles**; use GeoJSON only for tiny drafts/previews.
2. Apply strict `minzoom` / `maxzoom` limits per layer.
3. Enable **clustering** for dense point layers (biodiversity, buildings).
4. **2D mode default**; expose 3D Terrain DEM only as an opt-in toggle button.
5. Render rasters from **COG with overviews** via TiTiler.
6. **Lazy load** heavy plugins (`Terra Draw`, `swipe slider`, analysis wizard).
7. Activate at most **2–3 default layers** on initial map load.

## 6. Apache ECharts, Cards & Status Badges

- **Single Charting Library (MVP):** Use **Apache ECharts** exclusively for interactive frontend charts (transparent background matching card surface, dashed grid lines, `Inter 11px` axes, `JetBrains Mono` tooltips/values, animation ≤ `300ms`, colorblind-safe palette).
- **Empty-State Validator:** If `field_measurements` sample count is below the statistical minimum (e.g., for boxplots, correlations, Mann-Kendall trends), render a dashed-border empty state explaining the minimum requirement and linking to `Katalog Data`.
- **Distinct Card Top Borders (`2px`):**
  - Forest (`#14532d`) → *Indikator Spasial Otomatis*
  - Water (`#0f766e`) → *Uji Baku Mutu Terukur (Lab)*
  - Geothermal (`#c2410c`) → *Peringatan Ketidakpastian / Resolusi*
- **Sharp Status Badges (`radius: 2px`, `11px`, `600`):** `Terverifikasi Lapangan`, `Remote-Only`, `Indikatif / Draft`, `Belum Ada Uji`, `Draft AI`, `Spatial Fuzzing Aktif`, `DATA_CONTOH`.

### 6.1 Chart Coverage by Tier
- **Tier 1 (Implement in MVP):** Sankey LULC transitions, NDVI/NDMI/NBR/SAR time-series with seasonal bands, Flow-Path elevation profile, hypsometric curve & slope distribution, multi-ring buffer bar chart, What-If sensitivity tornado, Data Gap Heatmap, biodiversity rarefaction curve, distance-to-road bias heatmap, evidence-tier stacked bar, taxonomy treemap.
- **Tier 2/3 (Implement when data exists / deferred):** Confusion matrix heatmap & separability boxplots, field parameter threshold-band line charts, upstream–downstream boxplots/violins, sub-DAS correlation scatter, fragmentation trend, Backcasting gap chart, Wind Rose (Tier 3).

## 7. Dual PDF Print Templates (WeasyPrint, Profiles A / B / C)

- **Forced Print-Safe Light Mode:** Always override Dark Mode to pure white background (`#ffffff`) and dark text (`#1c1917`) inside `@media print`.
- **Charts:** Render print charts as crisp **Matplotlib SVG vectors** using the exact same JSON facts endpoint as ECharts.
- **Page Setup & A4 Landscape Inserts:**
  - Base pages: `A4 Portrait (210mm × 297mm)`, margins `18mm 18mm 15mm 18mm`.
  - Wide maps, elevation profiles, matrices: `A4 Landscape (297mm × 210mm)`, margins `14mm 16mm 14mm 16mm` via `.sheet-landscape { page: landscape; break-before: page; break-after: page; }`.
- **Approval / Signature Block:** **Omitted for now** (do not render signature columns in MVP templates).
- **Mandatory Map Frame Elements:** Title, Projected CRS, Legend, Graphic Scale Bar, North Arrow, Data Source.
- **Cover Wordmark:** `Geoforest_Monitoring` only — no plant, company, or concession name.

### 7.1 Template Comparison: National vs International

| Section | Variant 1 — National (`RKL-RPL / AMDAL-style`) | Variant 2 — International (`IFC EHS / ESIA-style`) |
| :--- | :--- | :--- |
| **Language** | Formal Indonesian (technical English terms italicized) | International structure (ID or EN via label dictionary) |
| **Ch. 1 Summary** | Ringkasan Eksekutif & Maksud Pemantauan (Profil A/B/C) | Executive Summary & Screening Scope (Evidence tier) |
| **Ch. 2 Methodology** | Metode, Sumber Data, CRS Terproyeksi, Batas Resolusi | Data Sources, Spatial Methodology, Provenance & Resolution Matrix |
| **Ch. 3 Results** | Tutupan Hutan, Kualitas Air/DAS, Biodiversitas, Sempadan | Biophysical & Proximity Screening (Natural vs Critical Habitat, Flow-Path) |
| **Ch. 4 Compliance** | Permen PUPR 28/2015, Keppres 32/1990, PP 22/2021, Kepmen LH 48/1996 | IFC EHS Geothermal & General, IFC PS6, HCV 1–6, IUCN/KBA, WHO |
| **Ch. 5 Actions** | Rencana Tindak Lanjut & Prioritas Ground Check | Mitigation Hierarchy (*Avoid → Minimize → Restore → Offset*) & Action Plan |
| **Landscape Inserts** | LULC Change Map, Riparian Setback Map, RKL-RPL Matrix | Landscape Risk Map, Flow-Path Profile, Data Gap Heatmap, HCV 1–6 Matrix |
| **Closing Block** | Attachments (GPKG/CSV), Spatial Association Disclaimer, Audit Run ID/QR | Limitations & Scientific Disclaimer, Provenance Log, Audit Hash/QR |

### 7.2 Adaptive Content Mapping
- **Profile A (`Remote-Only`):** Focus on remote-sensing anomalies & ground-check coordinates/checklist; lab columns explicitly state `Belum Ada Uji Lapangan` / `No Field Test Yet`.
- **Profile B (`Hybrid / Interim`):** Display per-subsection badges (`Verified` vs `Online Screening`) plus a `Data Gap Matrix`.
- **Profile C (`Comprehensive`):** Full evaluation combining spatial indicators vs measured lab values, HCV 1–6 verification state, dual-standard comparison, and human-reviewed AI draft narrative.
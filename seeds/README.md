# seeds/ — DATA_CONTOH

**Semua berkas di folder ini adalah `DATA_CONTOH` (data sintetis).** Tidak ada satu pun yang
berasal dari survei lapangan, citra satelit nyata, atau batas resmi. Setiap baris yang masuk
ke basis data dari folder ini wajib membawa `is_sample_data = true`, dan setiap tampilan di
UI maupun PDF wajib menampilkan badge **`DATA_CONTOH`**.

Jangan pernah memakai berkas ini untuk menyimpulkan kondisi lapangan, dan jangan pernah
menggantinya dengan tebakan batas konsesi, well pad, pipa, atau jalan operasional.

| Berkas | Isi | Dipakai oleh |
| :--- | :--- | :--- |
| `sample_allowlist.csv` | 3 baris `ID,Nama,Peran,KODE` untuk uji gate `KODE` valid/invalid | `POST /api/v1/admin/allowlist/import-csv` |
| `sample_aoi_sub_das.geojson` | 1 poligon sub-DAS sintetis (EPSG:4326), `srid_metric = 32748` (UTM 48S), `luas_ha = 6855.49` | `POST /api/v1/aoi`, `test_crs_projected.py` |
| `sample_biodiversity_gbif_inat.csv` | 20 rekord GBIF + iNaturalist dengan duplikat lintas-index yang disengaja | `services/dedup.py`, `test_dedup.py` |

## Catatan teknis

- Luas AOI dihitung pada **EPSG:32748** (meter), bukan pada derajat EPSG:4326. Nilai
  `6855.49 ha` (~68.6 km²) adalah hasil proyeksi UTM zona 48S untuk centroid
  `106.683728, -6.763028`.
- `sample_biodiversity_gbif_inat.csv` sengaja memuat 4 pasangan duplikat:
  - `S01`/`S02` dan `S10`/`S11` — duplikat lintas-index (iNaturalist *Research Grade*
    diindeks ulang GBIF dengan `publisher_occurrence_id` yang sama).
  - `S03`/`S04` — duplikat spatio-temporal (tanggal berdekatan, jarak ~30 m, ID berbeda).
  - `S07`/`S08` — duplikat taksonomi lewat sinonim (`Rana chalconota` →
    `Chalcorana chalconota`).
  - Hasil dedup yang benar: **16 rekord kanonik**, dengan provenance kedua sumber tetap
    tersimpan di `sources_json`.
- `S05` dan `S06` adalah spesies yang sama (`Nisaetus bartelsi`) tetapi berjarak ~10.1 km
  (10116.7 m pada EPSG:32748). Keduanya **tidak boleh** digabung — ini kontrol negatif
  untuk uji dedup.
- Spesies sensitif (`is_sensitive = true`) wajib mendapat `geom_fuzzy` pada grid kasar;
  titik aslinya tidak boleh keluar lewat tile publik atau edisi laporan eksternal.
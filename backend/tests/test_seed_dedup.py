import csv
from pathlib import Path

from app.services.dedup import deduplicate

SEED_CSV = Path(__file__).resolve().parents[2] / "seeds" / "sample_biodiversity_gbif_inat.csv"
SYNONYMS = {"rana chalconota": "chalcorana chalconota"}


def _load_seed_records() -> list[dict]:
    with SEED_CSV.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))
    records = []
    for row in rows:
        publisher_id = row["publisher_occurrence_id"]
        records.append(
            {
                "source": "inaturalist" if row["source"] == "inat" else row["source"],
                "source_id": publisher_id,
                "cross_ref_id": (
                    publisher_id
                    if row["source"] == "gbif" and publisher_id.startswith("INAT-")
                    else None
                ),
                "scientific_name": row["scientific_name"],
                "taxon_family": row["taxon_family"],
                "iucn_status": row["iucn_status"],
                "observed_at": row["observed_at"],
                "lon": float(row["longitude"]),
                "lat": float(row["latitude"]),
                "coord_uncertainty_m": float(row["coord_uncertainty_m"]),
                "evidence_tier": row["evidence_tier"],
                "is_sensitive": row["is_sensitive"] == "true",
            }
        )
    return records


def test_seed_csv_collapses_to_sixteen_canonical_records():
    records = _load_seed_records()
    assert len(records) == 20
    canonical = deduplicate(records, synonyms=SYNONYMS)
    assert len(canonical) == 16
    assert sum(len(c["sources_json"]) for c in canonical) == 20


def test_seed_cross_index_and_synonym_pairs_merge():
    canonical = deduplicate(_load_seed_records(), synonyms=SYNONYMS)
    by_name = {c["scientific_name"]: c for c in canonical}
    assert len(by_name["hylobates moloch"]["sources_json"]) == 2
    assert len(by_name["macaca fascicularis"]["sources_json"]) == 2
    assert len(by_name["panthera pardus"]["sources_json"]) == 2
    assert len(by_name["chalcorana chalconota"]["sources_json"]) == 2


def test_seed_negative_control_stays_separate():
    canonical = deduplicate(_load_seed_records(), synonyms=SYNONYMS)
    eagles = [c for c in canonical if c["scientific_name"] == "nisaetus bartelsi"]
    assert len(eagles) == 2
    assert {e["evidence_tier"] for e in eagles} == {"field", "research_grade"}


def test_seed_sensitive_records_are_fuzzed():
    canonical = deduplicate(_load_seed_records(), synonyms=SYNONYMS)
    sensitive = [c for c in canonical if c["is_sensitive"]]
    assert len(sensitive) == 6
    for record in sensitive:
        assert record["geom_fuzzy"] is not None
        assert record["geom_fuzzy"] != record["geom"]
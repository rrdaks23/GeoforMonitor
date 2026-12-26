from app.services.dedup import (
    deduplicate,
    distance_m,
    distance_to_roads_m,
    fuzz_point,
    normalize_name,
)


def _record(source, source_id, **overrides) -> dict:
    base = {
        "source": source,
        "source_id": source_id,
        "scientific_name": "Rafflesia arnoldii",
        "observed_at": "2026-05-01",
        "lon": 102.1,
        "lat": -0.4,
        "evidence_tier": "casual",
        "is_sensitive": False,
        "coord_uncertainty_m": 10.0,
    }
    base.update(overrides)
    return base


def test_cross_index_duplicate_collapses_with_provenance():
    inat = _record("inaturalist", "obs-123", evidence_tier="research_grade")
    gbif = _record("gbif", "gbif-999", cross_ref_id="obs-123")
    canonical = deduplicate([inat, gbif])
    assert len(canonical) == 1
    record = canonical[0]
    assert {s["source"] for s in record["sources_json"]} == {"gbif", "inaturalist"}
    assert {s["source_id"] for s in record["sources_json"]} == {"obs-123", "gbif-999"}
    assert record["evidence_tier"] == "research_grade"


def test_spatiotemporal_synonym_merge_keeps_strongest_tier():
    field_record = _record(
        "inaturalist",
        "obs-field-1",
        scientific_name="Panthera tigris",
        evidence_tier="field",
        lon=101.5,
        lat=-0.5,
    )
    gbif_record = _record(
        "gbif",
        "gbif-2",
        scientific_name="Panthera tigris sumatrae",
        evidence_tier="casual",
        lon=101.5003,
        lat=-0.5,
    )
    canonical = deduplicate(
        [field_record, gbif_record],
        synonyms={"panthera tigris sumatrae": "panthera tigris"},
    )
    assert len(canonical) == 1
    assert canonical[0]["evidence_tier"] == "field"
    assert canonical[0]["scientific_name"] == "panthera tigris"
    assert len(canonical[0]["sources_json"]) == 2


def test_sensitive_species_get_fuzzed_geometry():
    record = _record(
        "inaturalist", "obs-sens-1", is_sensitive=True, evidence_tier="research_grade"
    )
    canonical = deduplicate([record])
    assert len(canonical) == 1
    result = canonical[0]
    assert result["is_sensitive"] is True
    assert result["geom_fuzzy"] is not None
    assert result["geom_fuzzy"] != result["geom"]
    offset = distance_m(
        result["geom"][0], result["geom"][1], result["geom_fuzzy"][0], result["geom_fuzzy"][1]
    )
    assert 0 < offset <= 1000.0 * 2**0.5 + 1.0


def test_non_sensitive_record_has_no_fuzzy_geometry():
    canonical = deduplicate([_record("gbif", "gbif-open-1")])
    assert canonical[0]["geom_fuzzy"] is None


def test_non_duplicates_stay_separate():
    far_apart = _record("gbif", "gbif-far", lon=103.0, lat=-1.0)
    other_species = _record(
        "inaturalist", "obs-other", scientific_name="Buceros rhinoceros"
    )
    other_date = _record("gbif", "gbif-later", observed_at="2026-06-15")
    canonical = deduplicate(
        [_record("inaturalist", "obs-1"), far_apart, other_species, other_date]
    )
    assert len(canonical) == 4
    assert sum(len(c["sources_json"]) for c in canonical) == 4


def test_distance_to_road_is_in_meters():
    roads = [[[101.0, -0.5], [102.0, -0.5]]]
    distance = distance_to_roads_m(101.5, -0.501, roads)
    assert distance is not None
    assert 100.0 < distance < 130.0
    assert distance_to_roads_m(101.5, -0.501, None) is None


def test_sampling_bias_metric_attached_to_canonical():
    roads = [[[101.0, -0.4], [103.0, -0.4]]]
    canonical = deduplicate([_record("gbif", "gbif-bias-1")], roads=roads)
    # The lon/lat "parallel" bows a few meters in UTM, so near-zero, not exact zero.
    assert canonical[0]["distance_to_road_m"] < 10.0


def test_normalize_name_and_fuzz_point_are_deterministic():
    assert normalize_name("  Panthera   Tigris ", None) == "panthera tigris"
    first = fuzz_point(102.1, -0.4)
    second = fuzz_point(102.1, -0.4)
    assert first == second
    assert first != [102.1, -0.4]
LAYERS = {
    "aoi": {
        "table": "aoi_boundaries",
        "props": ["id", "nama", "skala", "luas_ha", "is_sample_data"],
        "fuzzy": False,
    },
    "rivers": {
        "table": "rivers",
        "props": ["id", "nama", "orde", "is_sample_data"],
        "fuzzy": False,
    },
    "roads": {
        "table": "roads",
        "props": ["id", "nama", "kategori", "is_sample_data"],
        "fuzzy": False,
    },
    "pressure_features": {
        "table": "pressure_features",
        "props": [
            "id",
            "kategori",
            "sub_tipe",
            "status_operasional",
            "verification_status",
            "is_sensitive",
        ],
        "fuzzy": True,
    },
    "biodiversity": {
        "table": "biodiversity_records",
        "props": [
            "id",
            "canonical_key",
            "scientific_name",
            "taxon_family",
            "iucn_status",
            "evidence_tier",
            "observed_at",
            "is_sensitive",
        ],
        "fuzzy": True,
    },
}


def build_mvt_query(layer: str, z: int, x: int, y: int, fuzz: bool) -> tuple[str, dict]:
    config = LAYERS[layer]
    props = ", ".join(config["props"])
    if config["fuzzy"]:
        # Fuzzing is enforced here in SQL so sensitive rows can never leak
        # precise coordinates through any client, flag or no flag.
        geom_expr = (
            "CASE WHEN :fuzz OR COALESCE(is_sensitive, FALSE) "
            "THEN geom_fuzzy ELSE geom END"
        )
    else:
        geom_expr = "geom"
    sql = f"""
WITH bounds AS (
    SELECT ST_TileEnvelope(:z, :x, :y) AS env
),
features AS (
    SELECT {props},
           ST_AsMVTGeom({geom_expr}, bounds.env, 4096, 64, TRUE) AS geom
    FROM {config['table']}, bounds
    WHERE ST_Intersects({geom_expr}, bounds.env)
)
SELECT ST_AsMVT(features, :layer, 4096, 'geom') FROM features
"""
    params = {"z": z, "x": x, "y": y, "layer": layer}
    if config["fuzzy"]:
        params["fuzz"] = fuzz
    return sql, params
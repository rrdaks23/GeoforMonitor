import hashlib
import math
from datetime import date

from pyproj import Transformer
from shapely.geometry import LineString, Point

from app.services.aoi import utm_srid

TIER_RANK = {"casual": 0, "research_grade": 1, "field": 2}


def normalize_name(name: str | None, synonyms: dict[str, str] | None = None) -> str:
    key = " ".join((name or "").lower().split())
    return (synonyms or {}).get(key, key)


def _parse_date(value) -> date | None:
    if not value:
        return None
    try:
        return date.fromisoformat(str(value))
    except ValueError:
        return None


def distance_m(lon1: float, lat1: float, lon2: float, lat2: float) -> float:
    srid = utm_srid((lon1 + lon2) / 2.0, (lat1 + lat2) / 2.0)
    tf = Transformer.from_crs(4326, srid, always_xy=True)
    x1, y1 = tf.transform(lon1, lat1)
    x2, y2 = tf.transform(lon2, lat2)
    return math.hypot(x1 - x2, y1 - y2)


def fuzz_point(lon: float, lat: float, grid_m: float = 1000.0) -> list[float]:
    srid = utm_srid(lon, lat)
    forward = Transformer.from_crs(4326, srid, always_xy=True)
    inverse = Transformer.from_crs(srid, 4326, always_xy=True)
    x, y = forward.transform(lon, lat)
    fx = round(x / grid_m) * grid_m
    fy = round(y / grid_m) * grid_m
    if abs(fx - x) < 1e-6 and abs(fy - y) < 1e-6:
        fx += grid_m / 2.0
        fy += grid_m / 2.0
    flon, flat = inverse.transform(fx, fy)
    return [flon, flat]


def distance_to_roads_m(lon: float, lat: float, roads: list | None) -> float | None:
    if not roads:
        return None
    srid = utm_srid(lon, lat)
    tf = Transformer.from_crs(4326, srid, always_xy=True)
    point = Point(*tf.transform(lon, lat))
    best = None
    for road in roads:
        coords = road.get("coords") if isinstance(road, dict) else road
        if not coords or len(coords) < 2:
            continue
        line = LineString([tf.transform(c[0], c[1]) for c in coords])
        dist = point.distance(line)
        if best is None or dist < best:
            best = dist
    return best


def _find(parent: list[int], i: int) -> int:
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


def _union(parent: list[int], a: int, b: int) -> None:
    ra, rb = _find(parent, a), _find(parent, b)
    if ra != rb:
        parent[rb] = ra


def deduplicate(
    records: list[dict],
    *,
    synonyms: dict[str, str] | None = None,
    spatial_tolerance_m: float = 100.0,
    date_tolerance_days: int = 1,
    roads: list | None = None,
    fuzzy_grid_m: float = 1000.0,
) -> list[dict]:
    parent = list(range(len(records)))
    names = [normalize_name(r.get("scientific_name"), synonyms) for r in records]

    inat_by_id = {
        r["source_id"]: i
        for i, r in enumerate(records)
        if r.get("source") == "inaturalist" and r.get("source_id")
    }
    for i, record in enumerate(records):
        cross_ref = record.get("cross_ref_id")
        if record.get("source") == "gbif" and cross_ref:
            j = inat_by_id.get(cross_ref)
            if j is not None and records[j].get("evidence_tier") == "research_grade":
                _union(parent, i, j)

    for i in range(len(records)):
        for j in range(i + 1, len(records)):
            if _find(parent, i) == _find(parent, j):
                continue
            if not names[i] or names[i] != names[j]:
                continue
            date_i = _parse_date(records[i].get("observed_at"))
            date_j = _parse_date(records[j].get("observed_at"))
            if date_i is None or date_j is None:
                continue
            if abs((date_i - date_j).days) > date_tolerance_days:
                continue
            ri, rj = records[i], records[j]
            if any(r.get(k) is None for r in (ri, rj) for k in ("lon", "lat")):
                continue
            if distance_m(ri["lon"], ri["lat"], rj["lon"], rj["lat"]) <= spatial_tolerance_m:
                _union(parent, i, j)

    clusters: dict[int, list[dict]] = {}
    for i, record in enumerate(records):
        clusters.setdefault(_find(parent, i), []).append(record)

    canonical = []
    for members in clusters.values():
        strongest = max(
            members, key=lambda r: TIER_RANK.get(r.get("evidence_tier", "casual"), 0)
        )
        identity = "|".join(sorted(f"{m['source']}:{m['source_id']}" for m in members))
        sensitive = any(m.get("is_sensitive") for m in members)
        lon, lat = strongest["lon"], strongest["lat"]
        canonical.append(
            {
                "canonical_key": hashlib.sha1(identity.encode("utf-8")).hexdigest(),
                "scientific_name": normalize_name(strongest.get("scientific_name"), synonyms),
                "taxon_family": strongest.get("taxon_family"),
                "iucn_status": strongest.get("iucn_status"),
                "evidence_tier": strongest.get("evidence_tier", "casual"),
                "observed_at": strongest.get("observed_at"),
                "coord_uncertainty_m": strongest.get("coord_uncertainty_m"),
                "is_sensitive": sensitive,
                "sources_json": [dict(m) for m in members],
                "geom": [lon, lat],
                "geom_fuzzy": fuzz_point(lon, lat, fuzzy_grid_m) if sensitive else None,
                "distance_to_road_m": distance_to_roads_m(lon, lat, roads),
            }
        )
    canonical.sort(key=lambda c: c["canonical_key"])
    return canonical
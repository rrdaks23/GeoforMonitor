import math

import numpy as np
from pyproj import Transformer
from shapely import transform as shapely_transform
from shapely.geometry import MultiPolygon, mapping, shape
from shapely.validation import explain_validity

SKALA_VALUES = ("sub_das", "blok", "custom")


class AoiValidationError(Exception):
    def __init__(self, error_code: str, message: str) -> None:
        self.error_code = error_code
        super().__init__(message)


def utm_srid(lon: float, lat: float) -> int:
    zone = min(60, max(1, int(math.floor((lon + 180.0) / 6.0)) + 1))
    return (32600 if lat >= 0 else 32700) + zone


def transformer_to(srid: int) -> Transformer:
    return Transformer.from_crs(4326, srid, always_xy=True)


def project_point(lon: float, lat: float, srid: int) -> tuple[float, float]:
    return transformer_to(srid).transform(lon, lat)


def unproject_point(x: float, y: float, srid: int) -> tuple[float, float]:
    return Transformer.from_crs(srid, 4326, always_xy=True).transform(x, y)


def area_hectares(geom, srid_metric: int) -> float:
    if srid_metric == 4326:
        # Hectares from degree-based area would be meaningless; force a metric CRS.
        raise AoiValidationError(
            "INVALID_CRS", "metric area must be computed in a projected CRS, not EPSG:4326"
        )
    tf = transformer_to(srid_metric)
    projected = shapely_transform(
        geom, lambda coords: np.column_stack(tf.transform(coords[:, 0], coords[:, 1]))
    )
    return projected.area / 10_000.0


def _crs_name_is_4326(name: str) -> bool:
    normalized = (name or "").upper()
    return "4326" in normalized or "CRS84" in normalized


def validate_feature(feature: dict):
    if not isinstance(feature, dict) or feature.get("type") != "Feature":
        raise AoiValidationError("TOPOLOGY_ERROR", "body must be a GeoJSON Feature")
    geometry = feature.get("geometry")
    if not isinstance(geometry, dict) or geometry.get("type") not in (
        "Polygon",
        "MultiPolygon",
    ):
        raise AoiValidationError(
            "TOPOLOGY_ERROR", "geometry must be a GeoJSON Polygon or MultiPolygon"
        )
    crs = feature.get("crs")
    if crs is not None:
        name = ((crs or {}).get("properties") or {}).get("name", "")
        if not _crs_name_is_4326(name):
            raise AoiValidationError(
                "INVALID_CRS", "AOI geometry must be supplied in EPSG:4326"
            )
    try:
        geom = shape(geometry)
    except Exception as exc:
        raise AoiValidationError("TOPOLOGY_ERROR", f"unreadable geometry: {exc}") from exc
    if geom.is_empty:
        raise AoiValidationError("TOPOLOGY_ERROR", "geometry is empty")
    if not geom.is_valid:
        raise AoiValidationError("TOPOLOGY_ERROR", explain_validity(geom))
    minx, miny, maxx, maxy = geom.bounds
    if not (-180.0 <= minx <= maxx <= 180.0 and -90.0 <= miny <= maxy <= 90.0):
        raise AoiValidationError(
            "INVALID_CRS", "coordinates outside EPSG:4326 lon/lat range; reprojection required"
        )
    return geom


def prepare_aoi(feature: dict) -> dict:
    geom = validate_feature(feature)
    if geom.geom_type == "Polygon":
        geom = MultiPolygon([geom])
    centroid = geom.centroid
    srid_metric = utm_srid(centroid.x, centroid.y)
    minx, miny, maxx, maxy = geom.bounds
    return {
        "geom": geom,
        "geojson": mapping(geom),
        "srid_metric": srid_metric,
        "luas_ha": area_hectares(geom, srid_metric),
        "centroid": [centroid.x, centroid.y],
        "bbox": [minx, miny, maxx, maxy],
    }
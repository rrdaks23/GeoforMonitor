import pytest
from pyproj import Transformer
from shapely.geometry import box

from app.services.aoi import (
    AoiValidationError,
    area_hectares,
    prepare_aoi,
    utm_srid,
)


def test_utm_zone_southern_hemisphere_indonesia():
    assert utm_srid(110.4, -7.5) == 32749
    assert utm_srid(110.4, 7.5) == 32649
    assert utm_srid(113.99, -7.0) == 32749
    assert utm_srid(114.0, -7.0) == 32750
    assert utm_srid(95.3, 5.5) == 32646


def _rectangle_feature_4326() -> dict:
    inverse = Transformer.from_crs(32749, 4326, always_xy=True)
    corners = [
        (500000.0, 9170000.0),
        (501000.0, 9170000.0),
        (501000.0, 9172000.0),
        (500000.0, 9172000.0),
        (500000.0, 9170000.0),
    ]
    ring = [list(inverse.transform(x, y)) for x, y in corners]
    return {
        "type": "Feature",
        "properties": {"nama": "Sub DAS Contoh", "skala": "sub_das"},
        "geometry": {"type": "Polygon", "coordinates": [ring]},
    }


def test_area_in_hectares_from_projected_crs():
    prepared = prepare_aoi(_rectangle_feature_4326())
    assert prepared["srid_metric"] == 32749
    assert prepared["luas_ha"] == pytest.approx(200.0, abs=0.5)
    assert len(prepared["centroid"]) == 2
    assert len(prepared["bbox"]) == 4
    minx, miny, maxx, maxy = prepared["bbox"]
    assert minx < prepared["centroid"][0] < maxx
    assert miny < prepared["centroid"][1] < maxy


def test_metric_computation_in_4326_rejected():
    geom = box(110.0, -7.6, 110.1, -7.5)
    with pytest.raises(AoiValidationError) as excinfo:
        area_hectares(geom, 4326)
    assert excinfo.value.error_code == "INVALID_CRS"


def test_self_intersecting_polygon_rejected():
    feature = {
        "type": "Feature",
        "properties": {"nama": "BOWTIE", "skala": "custom"},
        "geometry": {
            "type": "Polygon",
            "coordinates": [
                [
                    [110.0, -7.0],
                    [110.1, -7.1],
                    [110.1, -7.0],
                    [110.0, -7.1],
                    [110.0, -7.0],
                ]
            ],
        },
    }
    with pytest.raises(AoiValidationError) as excinfo:
        prepare_aoi(feature)
    assert excinfo.value.error_code == "TOPOLOGY_ERROR"


def test_wrong_crs_member_rejected():
    feature = _rectangle_feature_4326()
    feature["crs"] = {"type": "name", "properties": {"name": "EPSG:3857"}}
    with pytest.raises(AoiValidationError) as excinfo:
        prepare_aoi(feature)
    assert excinfo.value.error_code == "INVALID_CRS"


def test_projected_coordinates_rejected():
    feature = {
        "type": "Feature",
        "properties": {"nama": "UTM numbers", "skala": "blok"},
        "geometry": {
            "type": "Polygon",
            "coordinates": [
                [
                    [500000.0, 9170000.0],
                    [501000.0, 9170000.0],
                    [501000.0, 9172000.0],
                    [500000.0, 9172000.0],
                    [500000.0, 9170000.0],
                ]
            ],
        },
    }
    with pytest.raises(AoiValidationError) as excinfo:
        prepare_aoi(feature)
    assert excinfo.value.error_code == "INVALID_CRS"


def test_non_polygon_rejected():
    feature = {
        "type": "Feature",
        "properties": {"nama": "Point", "skala": "custom"},
        "geometry": {"type": "Point", "coordinates": [110.0, -7.0]},
    }
    with pytest.raises(AoiValidationError) as excinfo:
        prepare_aoi(feature)
    assert excinfo.value.error_code == "TOPOLOGY_ERROR"
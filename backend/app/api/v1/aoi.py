import json
import uuid

from fastapi import APIRouter, Body, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.deps import require_visitor
from app.db.schemas.aoi import AoiItem, AoiListResponse
from app.db.session import get_session
from app.services.allowlist import sanitize_text
from app.services.aoi import SKALA_VALUES, AoiValidationError, prepare_aoi

router = APIRouter(prefix="/aoi", tags=["aoi"])

_LIST_SQL = text(
    """
    SELECT id, nama, skala, srid_metric, luas_ha, is_sample_data,
           ST_X(ST_Centroid(geom)) AS centroid_lon,
           ST_Y(ST_Centroid(geom)) AS centroid_lat,
           ST_XMin(geom) AS min_lon, ST_YMin(geom) AS min_lat,
           ST_XMax(geom) AS max_lon, ST_YMax(geom) AS max_lat
    FROM aoi_boundaries
    ORDER BY id
    """
)

_INSERT_SQL = text(
    """
    INSERT INTO aoi_boundaries
        (id, nama, skala, srid_metric, luas_ha, sumber, is_baseline, is_sample_data, geom)
    VALUES
        (:id, :nama, :skala, :srid_metric, :luas_ha, 'user_upload', FALSE, FALSE,
         ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326))
    RETURNING id
    """
)


def _data_source_failure() -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={"detail": "AOI data source unavailable", "error_code": "ERROR_API"},
    )


@router.get("", response_model=AoiListResponse, dependencies=[Depends(require_visitor)])
def list_aoi(session: Session = Depends(get_session)):
    try:
        rows = session.execute(_LIST_SQL).mappings().all()
    except SQLAlchemyError:
        return _data_source_failure()
    items = [
        {
            "id": row["id"],
            "nama": row["nama"],
            "skala": row["skala"],
            "srid_metric": row["srid_metric"],
            "luas_ha": row["luas_ha"],
            "is_sample_data": row["is_sample_data"],
            "centroid": [row["centroid_lon"], row["centroid_lat"]],
            "bbox": [row["min_lon"], row["min_lat"], row["max_lon"], row["max_lat"]],
        }
        for row in rows
    ]
    return {"items": items}


@router.post(
    "",
    response_model=AoiItem,
    status_code=201,
    dependencies=[Depends(require_visitor)],
)
def create_aoi(feature: dict = Body(...), session: Session = Depends(get_session)):
    properties = feature.get("properties") or {}
    nama = sanitize_text(str(properties.get("nama") or ""))
    skala = properties.get("skala")
    if not nama:
        raise HTTPException(status_code=400, detail="properties.nama is required")
    if skala not in SKALA_VALUES:
        raise HTTPException(
            status_code=400, detail="properties.skala must be sub_das, blok or custom"
        )
    try:
        prepared = prepare_aoi(feature)
    except AoiValidationError as exc:
        return JSONResponse(
            status_code=400, content={"detail": str(exc), "error_code": exc.error_code}
        )
    aoi_id = uuid.uuid4()
    try:
        session.execute(
            _INSERT_SQL,
            {
                "id": str(aoi_id),
                "nama": nama,
                "skala": skala,
                "srid_metric": prepared["srid_metric"],
                "luas_ha": prepared["luas_ha"],
                "geojson": json.dumps(prepared["geojson"]),
            },
        )
        session.commit()
    except SQLAlchemyError:
        session.rollback()
        return _data_source_failure()
    return {
        "id": aoi_id,
        "nama": nama,
        "skala": skala,
        "srid_metric": prepared["srid_metric"],
        "luas_ha": prepared["luas_ha"],
        "is_sample_data": False,
        "centroid": prepared["centroid"],
        "bbox": prepared["bbox"],
    }
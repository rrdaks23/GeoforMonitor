import logging

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.deps import require_visitor
from app.db.queries.mvt import LAYERS, build_mvt_query
from app.db.session import get_session

logger = logging.getLogger("geoforest_monitoring.tiles")

router = APIRouter(prefix="/tiles", tags=["tiles"])


@router.get("/{layer}/{z}/{x}/{y}.mvt", dependencies=[Depends(require_visitor)])
def get_tile(
    layer: str,
    z: int,
    x: int,
    y: int,
    fuzz: bool = False,
    session: Session = Depends(get_session),
):
    if layer not in LAYERS:
        raise HTTPException(status_code=404, detail="unknown tile layer")
    if not (0 <= z <= 24 and 0 <= x < 2**z and 0 <= y < 2**z):
        raise HTTPException(status_code=400, detail="tile coordinates out of range")
    sql, params = build_mvt_query(layer, z, x, y, fuzz)
    try:
        data = session.execute(text(sql), params).scalar()
    except SQLAlchemyError:
        # A broken data source must surface ERROR_API, never a silently empty tile.
        logger.exception("MVT query failed for layer=%s z=%s x=%s y=%s", layer, z, x, y)
        return JSONResponse(
            status_code=503,
            content={"detail": "tile data source unavailable", "error_code": "ERROR_API"},
        )
    return Response(
        content=bytes(data) if data else b"",
        media_type="application/vnd.mapbox-vector-tile",
    )
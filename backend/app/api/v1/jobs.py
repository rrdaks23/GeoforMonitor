import logging
import uuid

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

logger = logging.getLogger("geoforest_monitoring.jobs")

router = APIRouter(prefix="/jobs", tags=["jobs"])

_STATE_MAP = {
    "STARTED": "running",
    "RETRY": "running",
    "SUCCESS": "succeeded",
    "FAILURE": "failed",
    "REVOKED": "cancelled",
}


@router.get("/{job_id}")
def get_job(job_id: str):
    try:
        uuid.UUID(job_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="unknown job id")
    try:
        from celery.result import AsyncResult

        from app.workers.celery_app import celery_app
    except Exception:
        logger.exception("celery result backend unavailable")
        return JSONResponse(
            status_code=503,
            content={"detail": "job backend unavailable", "error_code": "ERROR_API"},
        )
    try:
        result = AsyncResult(job_id, app=celery_app)
        state = result.state
        info = result.info if isinstance(result.info, dict) else {}
    except Exception:
        logger.exception("job lookup failed for %s", job_id)
        return JSONResponse(
            status_code=503,
            content={"detail": "job backend unavailable", "error_code": "ERROR_API"},
        )
    if state == "PENDING":
        raise HTTPException(status_code=404, detail="unknown job id")
    return {
        "job_id": job_id,
        "state": _STATE_MAP.get(state, state.lower()),
        "progress": info.get("progress", 100 if state == "SUCCESS" else 0),
        "error_code": info.get("error_code") if state == "FAILURE" else None,
        "result_url": info.get("result_url") if state == "SUCCESS" else None,
    }
from fastapi import APIRouter, Depends, HTTPException, Query, Request

from app.api.deps import get_repo, require_admin
from app.core.config import Settings, get_settings
from app.core.security import create_admin_token, passphrase_matches
from app.db.schemas.access import (
    AccessLogsResponse,
    AdminLoginRequest,
    AdminTokenResponse,
    AllowlistCreate,
    AllowlistItem,
    AllowlistListResponse,
    CsvImportResponse,
)
from app.services.allowlist import CsvFormatError, import_allowlist_csv, sanitize_text

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/login", response_model=AdminTokenResponse)
def admin_login(body: AdminLoginRequest, settings: Settings = Depends(get_settings)):
    if not passphrase_matches(body.passphrase, settings.admin_passphrase):
        raise HTTPException(status_code=401, detail="invalid passphrase")
    return {
        "admin_token": create_admin_token(
            settings.session_secret_key, settings.admin_ttl_seconds
        )
    }


@router.get(
    "/allowlist",
    response_model=AllowlistListResponse,
    dependencies=[Depends(require_admin)],
)
def list_allowlist(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    repo=Depends(get_repo),
):
    items, total = repo.list_allowlist(limit, offset)
    return {"items": items, "total": total}


@router.post(
    "/allowlist",
    response_model=AllowlistItem,
    status_code=201,
    dependencies=[Depends(require_admin)],
)
def create_allowlist_entry(body: AllowlistCreate, repo=Depends(get_repo)):
    nama = sanitize_text(body.nama)
    peran = sanitize_text(body.peran)
    kode = sanitize_text(body.kode, max_length=64)
    if not nama or not peran or not kode:
        raise HTTPException(status_code=400, detail="nama, peran and kode are required")
    if repo.find_by_kode(kode) is not None:
        raise HTTPException(status_code=409, detail="kode already exists")
    return repo.create_entry(nama, peran, kode)


@router.post(
    "/allowlist/import-csv",
    response_model=CsvImportResponse,
    dependencies=[Depends(require_admin)],
)
async def import_csv(request: Request, repo=Depends(get_repo), settings: Settings = Depends(get_settings)):
    # Parsed via request.form() so the module imports without python-multipart.
    form = await request.form()
    upload = form.get("file")
    if upload is None or not hasattr(upload, "read"):
        raise HTTPException(status_code=400, detail="multipart field 'file' is required")
    content = await upload.read()
    if len(content) > settings.max_csv_upload_bytes:
        raise HTTPException(status_code=413, detail="CSV exceeds the maximum upload size")
    try:
        return import_allowlist_csv(repo, content, max_rows=settings.max_csv_rows)
    except CsvFormatError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.patch(
    "/allowlist/{entry_id}/revoke",
    response_model=AllowlistItem,
    dependencies=[Depends(require_admin)],
)
def revoke_allowlist_entry(entry_id: int, repo=Depends(get_repo)):
    row = repo.revoke(entry_id)
    if row is None:
        raise HTTPException(status_code=404, detail="allowlist entry not found")
    return row


@router.get(
    "/logs", response_model=AccessLogsResponse, dependencies=[Depends(require_admin)]
)
def list_logs(
    status: str | None = Query(default=None),
    limit: int = Query(100, ge=1, le=500),
    repo=Depends(get_repo),
):
    if status is not None and status not in ("SUCCESS", "DENIED"):
        raise HTTPException(status_code=400, detail="status must be SUCCESS or DENIED")
    return {"items": repo.list_logs(status, limit)}
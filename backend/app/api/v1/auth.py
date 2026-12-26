from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from app.api.deps import get_mailer, get_repo, get_throttle
from app.core.config import Settings, get_settings
from app.core.security import TokenError, create_session_token, decode_token
from app.db.schemas.access import GateRequest, GateResponse
from app.services.allowlist import perform_gate

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/gate", response_model=GateResponse)
def gate(
    body: GateRequest,
    request: Request,
    repo=Depends(get_repo),
    mailer=Depends(get_mailer),
    throttle=Depends(get_throttle),
    settings: Settings = Depends(get_settings),
):
    session_id = None
    authorization = request.headers.get("authorization")
    if authorization and authorization.startswith("Bearer "):
        try:
            session_id = decode_token(
                authorization[7:], settings.session_secret_key, "visitor"
            ).get("sid")
        except TokenError:
            session_id = None
    result = perform_gate(
        repo,
        mailer,
        throttle,
        kode=body.kode.strip(),
        user_agent=request.headers.get("user-agent"),
        session_id=session_id,
    )
    if result["status"] == "DENIED":
        return JSONResponse(
            status_code=401, content={"detail": "KODE not found or inactive"}
        )
    entry = result["entry"]
    token = create_session_token(
        result["session_id"],
        entry["nama"],
        entry["peran"],
        settings.session_secret_key,
        settings.session_ttl_seconds,
    )
    return {"token": token, "user": {"nama": entry["nama"], "peran": entry["peran"]}}
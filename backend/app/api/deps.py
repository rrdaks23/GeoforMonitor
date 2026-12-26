from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.mail import AlertMailer, AlertThrottle
from app.core.security import TokenError, decode_token
from app.db.session import get_session
from app.services.allowlist import SqlAllowlistRepository

_throttle = AlertThrottle()


def get_throttle() -> AlertThrottle:
    return _throttle


def get_mailer(settings: Settings = Depends(get_settings)) -> AlertMailer:
    return AlertMailer(settings)


def get_repo(session: Session = Depends(get_session)) -> SqlAllowlistRepository:
    return SqlAllowlistRepository(session)


def _bearer_payload(
    authorization: str | None, settings: Settings, expected_typ: str
) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="missing bearer token")
    try:
        return decode_token(authorization[7:], settings.session_secret_key, expected_typ)
    except TokenError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


def require_visitor(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> dict:
    return _bearer_payload(authorization, settings, "visitor")


def require_admin(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> dict:
    return _bearer_payload(authorization, settings, "admin")
import base64
import hashlib
import hmac
import json
import time
import uuid


class TokenError(Exception):
    pass


def _b64encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64decode(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def _sign(payload: dict, secret: str) -> str:
    body = _b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signature = _b64encode(
        hmac.new(secret.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest()
    )
    return f"{body}.{signature}"


def create_session_token(
    session_id: str, nama: str, peran: str, secret: str, ttl_seconds: int
) -> str:
    now = int(time.time())
    return _sign(
        {
            "typ": "visitor",
            "sid": session_id,
            "nama": nama,
            "peran": peran,
            "iat": now,
            "exp": now + ttl_seconds,
        },
        secret,
    )


def create_admin_token(secret: str, ttl_seconds: int) -> str:
    now = int(time.time())
    return _sign(
        {"typ": "admin", "jti": uuid.uuid4().hex, "iat": now, "exp": now + ttl_seconds},
        secret,
    )


def decode_token(token: str, secret: str, expected_typ: str) -> dict:
    try:
        body, signature = token.split(".")
        expected = _b64encode(
            hmac.new(secret.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest()
        )
        if not hmac.compare_digest(signature, expected):
            raise TokenError("invalid token signature")
        payload = json.loads(_b64decode(body))
    except (ValueError, json.JSONDecodeError) as exc:
        raise TokenError("malformed token") from exc
    if not isinstance(payload, dict) or payload.get("typ") != expected_typ:
        raise TokenError("wrong token type")
    if payload.get("exp", 0) < time.time():
        raise TokenError("token expired")
    return payload


def passphrase_matches(supplied: str, configured: str) -> bool:
    if not configured:
        return False
    return hmac.compare_digest(supplied.encode("utf-8"), configured.encode("utf-8"))
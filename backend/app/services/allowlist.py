import csv
import io
import re
import uuid
from datetime import datetime, timezone
from typing import Protocol

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.mail import compact_user_agent
from app.db.models.access import AccessAllowlist, AccessLog

EXPECTED_CSV_HEADER = ["ID", "Nama", "Peran", "KODE"]
_HTML_SIGNIFICANT = re.compile(r"[<>&\"']")


def sanitize_text(value: str, max_length: int = 200) -> str:
    cleaned = _HTML_SIGNIFICANT.sub("", value or "")
    return re.sub(r"\s+", " ", cleaned).strip()[:max_length]


class CsvFormatError(Exception):
    pass


class AllowlistRepository(Protocol):
    def find_active_by_kode(self, kode: str) -> dict | None: ...
    def find_by_kode(self, kode: str) -> dict | None: ...
    def insert_log(self, **fields) -> dict: ...
    def list_allowlist(self, limit: int, offset: int) -> tuple[list[dict], int]: ...
    def create_entry(self, nama: str, peran: str, kode: str) -> dict: ...
    def revoke(self, entry_id: int) -> dict | None: ...
    def list_logs(self, status: str | None, limit: int) -> list[dict]: ...


def _entry_dict(row: AccessAllowlist) -> dict:
    return {
        "id": row.id,
        "nama": row.nama,
        "peran": row.peran,
        "kode": row.kode,
        "status_aktif": row.status_aktif,
        "created_at": row.created_at,
    }


def _log_dict(row: AccessLog) -> dict:
    return {
        "id": row.id,
        "kode_ref": row.kode_ref,
        "nama_snapshot": row.nama_snapshot,
        "peran_snapshot": row.peran_snapshot,
        "status": row.status,
        "session_id": row.session_id,
        "user_agent": row.user_agent,
        "accessed_at": row.accessed_at,
    }


class SqlAllowlistRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def find_active_by_kode(self, kode: str) -> dict | None:
        row = self._session.execute(
            select(AccessAllowlist).where(
                AccessAllowlist.kode == kode, AccessAllowlist.status_aktif.is_(True)
            )
        ).scalar_one_or_none()
        return _entry_dict(row) if row else None

    def find_by_kode(self, kode: str) -> dict | None:
        row = self._session.execute(
            select(AccessAllowlist).where(AccessAllowlist.kode == kode)
        ).scalar_one_or_none()
        return _entry_dict(row) if row else None

    def insert_log(self, **fields) -> dict:
        row = AccessLog(**fields)
        self._session.add(row)
        self._session.commit()
        self._session.refresh(row)
        return _log_dict(row)

    def list_allowlist(self, limit: int, offset: int) -> tuple[list[dict], int]:
        total = self._session.execute(
            select(func.count()).select_from(AccessAllowlist)
        ).scalar_one()
        rows = (
            self._session.execute(
                select(AccessAllowlist).order_by(AccessAllowlist.id).limit(limit).offset(offset)
            )
            .scalars()
            .all()
        )
        return [_entry_dict(row) for row in rows], total

    def create_entry(self, nama: str, peran: str, kode: str) -> dict:
        row = AccessAllowlist(nama=nama, peran=peran, kode=kode, status_aktif=True)
        self._session.add(row)
        self._session.commit()
        self._session.refresh(row)
        return _entry_dict(row)

    def revoke(self, entry_id: int) -> dict | None:
        row = self._session.get(AccessAllowlist, entry_id)
        if row is None:
            return None
        row.status_aktif = False
        self._session.commit()
        self._session.refresh(row)
        return _entry_dict(row)

    def list_logs(self, status: str | None, limit: int) -> list[dict]:
        stmt = select(AccessLog).order_by(AccessLog.accessed_at.desc(), AccessLog.id.desc())
        if status is not None:
            stmt = stmt.where(AccessLog.status == status)
        rows = self._session.execute(stmt.limit(limit)).scalars().all()
        return [_log_dict(row) for row in rows]


def perform_gate(
    repo: AllowlistRepository,
    mailer,
    throttle,
    *,
    kode: str,
    user_agent: str | None,
    session_id: str | None = None,
    now: datetime | None = None,
) -> dict:
    now = now or datetime.now(timezone.utc)
    entry = repo.find_active_by_kode(kode)
    sid = session_id or uuid.uuid4().hex
    status = "SUCCESS" if entry else "DENIED"
    ua = compact_user_agent(user_agent)
    repo.insert_log(
        kode_ref=kode,
        nama_snapshot=entry["nama"] if entry else None,
        peran_snapshot=entry["peran"] if entry else None,
        status=status,
        session_id=sid,
        user_agent=ua,
        accessed_at=now,
    )
    # Success mail is throttled per session; repeated failures are keyed by
    # kode+user-agent so a brute-force loop cannot flood the owner inbox.
    throttle_key = sid if status == "SUCCESS" else ("denied", kode, ua)
    if throttle.allow(throttle_key, status):
        mailer.send_access_alert(
            nama=entry["nama"] if entry else None,
            peran=entry["peran"] if entry else None,
            kode=kode,
            status=status,
            session_id=sid,
            user_agent=ua,
            accessed_at=now,
        )
    return {"status": status, "session_id": sid, "entry": entry}


def import_allowlist_csv(
    repo: AllowlistRepository, content: bytes, *, max_rows: int = 10_000
) -> dict:
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise CsvFormatError("file is not valid UTF-8 CSV") from exc
    reader = csv.reader(io.StringIO(text))
    header = next(reader, None)
    if header is None:
        raise CsvFormatError("empty CSV file")
    if [cell.strip() for cell in header] != EXPECTED_CSV_HEADER:
        raise CsvFormatError("header must be exactly ID,Nama,Peran,KODE")
    inserted = 0
    skipped = 0
    errors: list[dict] = []
    seen: set[str] = set()
    for row_number, row in enumerate(reader, start=1):
        if row_number > max_rows:
            raise CsvFormatError(f"CSV exceeds the {max_rows} data-row limit")
        if not row or all(not cell.strip() for cell in row):
            continue
        if len(row) != 4:
            errors.append({"row": row_number, "reason": "expected 4 columns ID,Nama,Peran,KODE"})
            continue
        nama = sanitize_text(row[1])
        peran = sanitize_text(row[2])
        kode = sanitize_text(row[3], max_length=64)
        if not nama or not peran or not kode:
            errors.append({"row": row_number, "reason": "Nama, Peran and KODE are required"})
            continue
        if kode in seen or repo.find_by_kode(kode) is not None:
            skipped += 1
            continue
        repo.create_entry(nama, peran, kode)
        seen.add(kode)
        inserted += 1
    return {"inserted": inserted, "skipped": skipped, "errors": errors}
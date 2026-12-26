from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_mailer, get_repo, get_throttle
from app.core.config import Settings, get_settings
from app.core.mail import AlertThrottle
from app.main import create_app


class InMemoryRepo:
    def __init__(self) -> None:
        self.entries: dict[int, dict] = {}
        self.logs: list[dict] = []
        self._next_id = 1
        self._next_log_id = 1

    def find_active_by_kode(self, kode: str) -> dict | None:
        for row in self.entries.values():
            if row["kode"] == kode and row["status_aktif"]:
                return dict(row)
        return None

    def find_by_kode(self, kode: str) -> dict | None:
        for row in self.entries.values():
            if row["kode"] == kode:
                return dict(row)
        return None

    def insert_log(self, **fields) -> dict:
        record = {"id": self._next_log_id, **fields}
        self._next_log_id += 1
        self.logs.append(record)
        return record

    def list_allowlist(self, limit: int, offset: int) -> tuple[list[dict], int]:
        rows = list(self.entries.values())
        return [dict(r) for r in rows[offset : offset + limit]], len(rows)

    def create_entry(self, nama: str, peran: str, kode: str) -> dict:
        row = {
            "id": self._next_id,
            "nama": nama,
            "peran": peran,
            "kode": kode,
            "status_aktif": True,
            "created_at": datetime.now(timezone.utc),
        }
        self._next_id += 1
        self.entries[row["id"]] = row
        return dict(row)

    def revoke(self, entry_id: int) -> dict | None:
        row = self.entries.get(entry_id)
        if row is None:
            return None
        row["status_aktif"] = False
        return dict(row)

    def list_logs(self, status: str | None, limit: int) -> list[dict]:
        rows = list(reversed(self.logs))
        if status is not None:
            rows = [r for r in rows if r["status"] == status]
        return [dict(r) for r in rows[:limit]]


class CapturingMailer:
    def __init__(self) -> None:
        self.sent: list[dict] = []

    def send_access_alert(self, **fields) -> bool:
        self.sent.append(fields)
        return True


@pytest.fixture
def settings() -> Settings:
    return Settings(
        _env_file=None,
        app_env="test",
        session_secret_key="test-secret-key",
        admin_passphrase="correct-passphrase",
        smtp_host="",
        owner_notify_email="",
    )


@pytest.fixture
def repo() -> InMemoryRepo:
    return InMemoryRepo()


@pytest.fixture
def mailer() -> CapturingMailer:
    return CapturingMailer()


@pytest.fixture
def throttle() -> AlertThrottle:
    return AlertThrottle()


@pytest.fixture
def client(settings, repo, mailer, throttle):
    application = create_app()
    application.dependency_overrides[get_settings] = lambda: settings
    application.dependency_overrides[get_repo] = lambda: repo
    application.dependency_overrides[get_mailer] = lambda: mailer
    application.dependency_overrides[get_throttle] = lambda: throttle
    with TestClient(application) as test_client:
        yield test_client


def seed_allowlist(repo: InMemoryRepo) -> None:
    repo.create_entry("Budi Santoso", "Peneliti", "KODE-AKTIF-01")
    inactive = repo.create_entry("Siti Rahma", "Relawan", "KODE-MATI-02")
    repo.revoke(inactive["id"])
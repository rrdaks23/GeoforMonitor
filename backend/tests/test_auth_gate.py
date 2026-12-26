from app.core.mail import email_subject
from tests.conftest import seed_allowlist


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_valid_kode_returns_token_and_logs_success(client, repo, mailer):
    seed_allowlist(repo)
    response = client.post(
        "/api/v1/auth/gate",
        json={"kode": "KODE-AKTIF-01"},
        headers={"User-Agent": "pytest-agent/1.0"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["token"]
    assert body["user"] == {"nama": "Budi Santoso", "peran": "Peneliti"}
    assert len(repo.logs) == 1
    log = repo.logs[0]
    assert log["status"] == "SUCCESS"
    assert log["kode_ref"] == "KODE-AKTIF-01"
    assert log["nama_snapshot"] == "Budi Santoso"
    assert log["session_id"]
    assert log["user_agent"] == "pytest-agent/1.0"
    assert log["accessed_at"] is not None
    assert len(mailer.sent) == 1
    assert mailer.sent[0]["status"] == "SUCCESS"
    assert mailer.sent[0]["kode"] == "KODE-AKTIF-01"


def test_email_subject_exact_brand():
    assert (
        email_subject("Budi Santoso", "Peneliti")
        == "[Geoforest_Monitoring] New Access — Budi Santoso (Peneliti)"
    )


def test_unknown_kode_denied_and_logged(client, repo, mailer):
    seed_allowlist(repo)
    response = client.post("/api/v1/auth/gate", json={"kode": "TIDAK-ADA"})
    assert response.status_code == 401
    assert response.json() == {"detail": "KODE not found or inactive"}
    assert repo.logs[-1]["status"] == "DENIED"
    assert repo.logs[-1]["nama_snapshot"] is None
    assert len(mailer.sent) == 1
    assert mailer.sent[0]["status"] == "DENIED"


def test_inactive_kode_denied(client, repo):
    seed_allowlist(repo)
    response = client.post("/api/v1/auth/gate", json={"kode": "KODE-MATI-02"})
    assert response.status_code == 401
    assert repo.logs[-1]["status"] == "DENIED"


def test_repeated_attempts_in_one_session_send_one_email(client, repo, mailer):
    seed_allowlist(repo)
    first = client.post(
        "/api/v1/auth/gate",
        json={"kode": "KODE-AKTIF-01"},
        headers={"User-Agent": "pytest-agent/1.0"},
    )
    token = first.json()["token"]
    second = client.post(
        "/api/v1/auth/gate",
        json={"kode": "KODE-AKTIF-01"},
        headers={"Authorization": f"Bearer {token}", "User-Agent": "pytest-agent/1.0"},
    )
    assert second.status_code == 200
    assert len(repo.logs) == 2
    assert repo.logs[0]["session_id"] == repo.logs[1]["session_id"]
    assert len(mailer.sent) == 1


def test_repeated_failures_are_rate_limited(client, repo, mailer):
    seed_allowlist(repo)
    for _ in range(4):
        response = client.post(
            "/api/v1/auth/gate",
            json={"kode": "TIDAK-ADA"},
            headers={"User-Agent": "pytest-agent/1.0"},
        )
        assert response.status_code == 401
    assert len(repo.logs) == 4
    assert all(log["status"] == "DENIED" for log in repo.logs)
    assert len(mailer.sent) == 1


def test_visitor_token_rejected_on_admin_routes(client, repo):
    seed_allowlist(repo)
    token = client.post(
        "/api/v1/auth/gate", json={"kode": "KODE-AKTIF-01"}
    ).json()["token"]
    response = client.get(
        "/api/v1/admin/allowlist", headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 401


def test_admin_wrong_passphrase_rejected(client):
    response = client.post("/api/v1/admin/login", json={"passphrase": "wrong"})
    assert response.status_code == 401


def test_admin_login_and_allowlist_crud(client, repo):
    seed_allowlist(repo)
    login = client.post("/api/v1/admin/login", json={"passphrase": "correct-passphrase"})
    assert login.status_code == 200
    admin_token = login.json()["admin_token"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    listing = client.get("/api/v1/admin/allowlist?limit=50&offset=0", headers=headers)
    assert listing.status_code == 200
    body = listing.json()
    assert body["total"] == 2
    assert {"id", "nama", "peran", "kode", "status_aktif", "created_at"} <= set(
        body["items"][0]
    )

    created = client.post(
        "/api/v1/admin/allowlist",
        json={"nama": "Andi", "peran": "Staf", "kode": "KODE-BARU-03"},
        headers=headers,
    )
    assert created.status_code == 201
    entry_id = created.json()["id"]

    duplicate = client.post(
        "/api/v1/admin/allowlist",
        json={"nama": "Andi Lagi", "peran": "Staf", "kode": "KODE-BARU-03"},
        headers=headers,
    )
    assert duplicate.status_code == 409

    revoked = client.patch(
        f"/api/v1/admin/allowlist/{entry_id}/revoke", headers=headers
    )
    assert revoked.status_code == 200
    assert revoked.json()["status_aktif"] is False

    missing = client.patch("/api/v1/admin/allowlist/9999/revoke", headers=headers)
    assert missing.status_code == 404

    logs = client.get("/api/v1/admin/logs?status=SUCCESS&limit=100", headers=headers)
    assert logs.status_code == 200
    assert all(item["status"] == "SUCCESS" for item in logs.json()["items"])


def test_admin_routes_require_token(client):
    assert client.get("/api/v1/admin/allowlist").status_code == 401
    assert client.get("/api/v1/admin/logs").status_code == 401


def test_csv_import_sanitizes_and_reports(client, repo):
    seed_allowlist(repo)
    admin_token = client.post(
        "/api/v1/admin/login", json={"passphrase": "correct-passphrase"}
    ).json()["admin_token"]
    csv_content = (
        "ID,Nama,Peran,KODE\n"
        "1,<script>alert(1)</script>Ani, Peneliti & Staf ,KODE-CSV-01\n"
        "2,Budi Santoso,Peneliti,KODE-AKTIF-01\n"
        "3,,Staf,KODE-CSV-02\n"
        "4,Citra,Relawan,KODE-CSV-03\n"
        "5,Citra Duplikat,Relawan,KODE-CSV-03\n"
    )
    response = client.post(
        "/api/v1/admin/allowlist/import-csv",
        headers={"Authorization": f"Bearer {admin_token}"},
        files={"file": ("allowlist.csv", csv_content.encode("utf-8"), "text/csv")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["inserted"] == 2
    assert body["skipped"] == 2
    assert body["errors"] == [{"row": 3, "reason": "Nama, Peran and KODE are required"}]
    stored = repo.find_by_kode("KODE-CSV-01")
    assert stored["nama"] == "scriptalert(1)/scriptAni"
    assert "<" not in stored["nama"] and ">" not in stored["nama"]


def test_csv_import_rejects_bad_header(client, repo):
    seed_allowlist(repo)
    admin_token = client.post(
        "/api/v1/admin/login", json={"passphrase": "correct-passphrase"}
    ).json()["admin_token"]
    response = client.post(
        "/api/v1/admin/allowlist/import-csv",
        headers={"Authorization": f"Bearer {admin_token}"},
        files={"file": ("bad.csv", b"Nama,Peran,KODE\nAni,Peneliti,X\n", "text/csv")},
    )
    assert response.status_code == 400
from datetime import datetime

from pydantic import BaseModel, Field


class GateRequest(BaseModel):
    kode: str = Field(min_length=1, max_length=64)


class GateUser(BaseModel):
    nama: str
    peran: str


class GateResponse(BaseModel):
    token: str
    user: GateUser


class AdminLoginRequest(BaseModel):
    passphrase: str = Field(min_length=1, max_length=256)


class AdminTokenResponse(BaseModel):
    admin_token: str


class AllowlistItem(BaseModel):
    id: int
    nama: str
    peran: str
    kode: str
    status_aktif: bool
    created_at: datetime


class AllowlistCreate(BaseModel):
    nama: str = Field(min_length=1, max_length=200)
    peran: str = Field(min_length=1, max_length=200)
    kode: str = Field(min_length=1, max_length=64)


class AllowlistListResponse(BaseModel):
    items: list[AllowlistItem]
    total: int


class AccessLogItem(BaseModel):
    id: int
    kode_ref: str | None
    nama_snapshot: str | None
    peran_snapshot: str | None
    status: str
    session_id: str | None
    user_agent: str | None
    accessed_at: datetime


class AccessLogsResponse(BaseModel):
    items: list[AccessLogItem]


class CsvRowError(BaseModel):
    row: int
    reason: str


class CsvImportResponse(BaseModel):
    inserted: int
    skipped: int
    errors: list[CsvRowError]
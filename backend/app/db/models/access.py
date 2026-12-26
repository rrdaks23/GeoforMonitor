from datetime import datetime

from sqlalchemy import BigInteger, Boolean, CheckConstraint, DateTime, Index, Integer, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class AccessAllowlist(Base):
    __tablename__ = "access_allowlist"
    __table_args__ = (
        Index("ix_access_allowlist_kode_active", "kode", "status_aktif"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nama: Mapped[str] = mapped_column(Text, nullable=False)
    peran: Mapped[str] = mapped_column(Text, nullable=False)
    kode: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    status_aktif: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class AccessLog(Base):
    __tablename__ = "access_logs"
    __table_args__ = (
        CheckConstraint("status IN ('SUCCESS', 'DENIED')", name="ck_access_logs_status"),
        Index("ix_access_logs_session", "session_id"),
        Index("ix_access_logs_status_time", "status", "accessed_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    kode_ref: Mapped[str | None] = mapped_column(Text)
    nama_snapshot: Mapped[str | None] = mapped_column(Text)
    peran_snapshot: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, nullable=False)
    session_id: Mapped[str | None] = mapped_column(Text)
    user_agent: Mapped[str | None] = mapped_column(Text)
    accessed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
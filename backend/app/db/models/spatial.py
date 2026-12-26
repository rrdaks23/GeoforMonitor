import uuid
from datetime import date, datetime

from geoalchemy2 import Geometry
from sqlalchemy import Boolean, Date, DateTime, Float, Index, Integer, Text, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class AoiBoundary(Base):
    __tablename__ = "aoi_boundaries"
    __table_args__ = (Index("ix_aoi_boundaries_geom", "geom", postgresql_using="gist"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama: Mapped[str | None] = mapped_column(Text)
    skala: Mapped[str | None] = mapped_column(Text)
    srid_metric: Mapped[int] = mapped_column(Integer, nullable=False)
    luas_ha: Mapped[float | None] = mapped_column(Float)
    sumber: Mapped[str | None] = mapped_column(Text)
    is_baseline: Mapped[bool | None] = mapped_column(Boolean)
    is_sample_data: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("FALSE")
    )
    geom = mapped_column(Geometry(geometry_type="MULTIPOLYGON", srid=4326))


class River(Base):
    __tablename__ = "rivers"
    __table_args__ = (Index("ix_rivers_geom", "geom", postgresql_using="gist"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama: Mapped[str | None] = mapped_column(Text)
    orde: Mapped[int | None] = mapped_column(Integer)
    is_sample_data: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("FALSE")
    )
    geom = mapped_column(Geometry(geometry_type="MULTILINESTRING", srid=4326))


class Road(Base):
    __tablename__ = "roads"
    __table_args__ = (Index("ix_roads_geom", "geom", postgresql_using="gist"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama: Mapped[str | None] = mapped_column(Text)
    kategori: Mapped[str | None] = mapped_column(Text)
    is_sample_data: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("FALSE")
    )
    geom = mapped_column(Geometry(geometry_type="MULTILINESTRING", srid=4326))


class PressureFeature(Base):
    __tablename__ = "pressure_features"
    __table_args__ = (
        Index("ix_pressure_features_geom", "geom", postgresql_using="gist"),
        Index("ix_pressure_features_geom_fuzzy", "geom_fuzzy", postgresql_using="gist"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    kategori: Mapped[str | None] = mapped_column(Text)
    sub_tipe: Mapped[str | None] = mapped_column(Text)
    status_operasional: Mapped[str | None] = mapped_column(Text)
    verification_status: Mapped[str | None] = mapped_column(Text)
    is_sensitive: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("FALSE")
    )
    is_sample_data: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("FALSE")
    )
    geom = mapped_column(Geometry(geometry_type="GEOMETRY", srid=4326))
    geom_fuzzy = mapped_column(Geometry(geometry_type="GEOMETRY", srid=4326))


class BiodiversityRecord(Base):
    __tablename__ = "biodiversity_records"
    __table_args__ = (
        Index("ix_biodiversity_records_geom", "geom", postgresql_using="gist"),
        Index("ix_biodiversity_records_geom_fuzzy", "geom_fuzzy", postgresql_using="gist"),
        Index("ix_biodiversity_records_observed_at", "observed_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    canonical_key: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    scientific_name: Mapped[str | None] = mapped_column(Text)
    taxon_family: Mapped[str | None] = mapped_column(Text)
    iucn_status: Mapped[str | None] = mapped_column(Text)
    observed_at: Mapped[date | None] = mapped_column(Date)
    coord_uncertainty_m: Mapped[float | None] = mapped_column(Float)
    evidence_tier: Mapped[str | None] = mapped_column(Text)
    sources_json = mapped_column(JSONB)
    is_sensitive: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("FALSE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    geom = mapped_column(Geometry(geometry_type="POINT", srid=4326))
    geom_fuzzy = mapped_column(Geometry(geometry_type="POINT", srid=4326))
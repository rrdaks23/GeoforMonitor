"""Initial PostGIS schema for Phase 1 access control and Phase 2 map layers.

Revision ID: 0001
Revises:
Create Date: 2026-12-26

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from geoalchemy2 import Geometry
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")

    op.create_table(
        "access_allowlist",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nama", sa.Text(), nullable=False),
        sa.Column("peran", sa.Text(), nullable=False),
        sa.Column("kode", sa.Text(), nullable=False),
        sa.Column("status_aktif", sa.Boolean(), nullable=False, server_default=sa.text("TRUE")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.UniqueConstraint("kode", name="uq_access_allowlist_kode"),
    )
    op.create_index("ix_access_allowlist_kode_active", "access_allowlist", ["kode", "status_aktif"])

    op.create_table(
        "access_logs",
        sa.Column("id", sa.BigInteger(), primary_key=True),
        sa.Column("kode_ref", sa.Text()),
        sa.Column("nama_snapshot", sa.Text()),
        sa.Column("peran_snapshot", sa.Text()),
        sa.Column("status", sa.Text(), nullable=False),
        sa.Column("session_id", sa.Text()),
        sa.Column("user_agent", sa.Text()),
        sa.Column("accessed_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.CheckConstraint("status IN ('SUCCESS', 'DENIED')", name="ck_access_logs_status"),
    )
    op.create_index("ix_access_logs_session", "access_logs", ["session_id"])
    op.create_index("ix_access_logs_status_time", "access_logs", ["status", "accessed_at"])

    op.create_table(
        "aoi_boundaries",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("nama", sa.Text()),
        sa.Column("skala", sa.Text()),
        sa.Column("srid_metric", sa.Integer(), nullable=False),
        sa.Column("luas_ha", sa.Float()),
        sa.Column("sumber", sa.Text()),
        sa.Column("is_baseline", sa.Boolean()),
        sa.Column("is_sample_data", sa.Boolean(), nullable=False, server_default=sa.text("FALSE")),
        sa.Column("geom", Geometry(geometry_type="MULTIPOLYGON", srid=4326)),
    )
    op.create_index("ix_aoi_boundaries_geom", "aoi_boundaries", ["geom"], postgresql_using="gist")

    op.create_table(
        "rivers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("nama", sa.Text()),
        sa.Column("orde", sa.Integer()),
        sa.Column("is_sample_data", sa.Boolean(), nullable=False, server_default=sa.text("FALSE")),
        sa.Column("geom", Geometry(geometry_type="MULTILINESTRING", srid=4326)),
    )
    op.create_index("ix_rivers_geom", "rivers", ["geom"], postgresql_using="gist")

    op.create_table(
        "roads",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("nama", sa.Text()),
        sa.Column("kategori", sa.Text()),
        sa.Column("is_sample_data", sa.Boolean(), nullable=False, server_default=sa.text("FALSE")),
        sa.Column("geom", Geometry(geometry_type="MULTILINESTRING", srid=4326)),
    )
    op.create_index("ix_roads_geom", "roads", ["geom"], postgresql_using="gist")

    op.create_table(
        "pressure_features",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("kategori", sa.Text()),
        sa.Column("sub_tipe", sa.Text()),
        sa.Column("status_operasional", sa.Text()),
        sa.Column("verification_status", sa.Text()),
        sa.Column("is_sensitive", sa.Boolean(), nullable=False, server_default=sa.text("FALSE")),
        sa.Column("is_sample_data", sa.Boolean(), nullable=False, server_default=sa.text("FALSE")),
        sa.Column("geom", Geometry(geometry_type="GEOMETRY", srid=4326)),
        sa.Column("geom_fuzzy", Geometry(geometry_type="GEOMETRY", srid=4326)),
    )
    op.create_index("ix_pressure_features_geom", "pressure_features", ["geom"], postgresql_using="gist")
    op.create_index("ix_pressure_features_geom_fuzzy", "pressure_features", ["geom_fuzzy"], postgresql_using="gist")

    op.create_table(
        "biodiversity_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("canonical_key", sa.Text(), nullable=False),
        sa.Column("scientific_name", sa.Text()),
        sa.Column("taxon_family", sa.Text()),
        sa.Column("iucn_status", sa.Text()),
        sa.Column("observed_at", sa.Date()),
        sa.Column("coord_uncertainty_m", sa.Float()),
        sa.Column("evidence_tier", sa.Text()),
        sa.Column("sources_json", postgresql.JSONB()),
        sa.Column("is_sensitive", sa.Boolean(), nullable=False, server_default=sa.text("FALSE")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.Column("geom", Geometry(geometry_type="POINT", srid=4326)),
        sa.Column("geom_fuzzy", Geometry(geometry_type="POINT", srid=4326)),
        sa.UniqueConstraint("canonical_key", name="uq_biodiversity_records_canonical_key"),
    )
    op.create_index("ix_biodiversity_records_geom", "biodiversity_records", ["geom"], postgresql_using="gist")
    op.create_index("ix_biodiversity_records_geom_fuzzy", "biodiversity_records", ["geom_fuzzy"], postgresql_using="gist")
    op.create_index("ix_biodiversity_records_observed_at", "biodiversity_records", ["observed_at"])


def downgrade() -> None:
    op.drop_table("biodiversity_records")
    op.drop_table("pressure_features")
    op.drop_table("roads")
    op.drop_table("rivers")
    op.drop_table("aoi_boundaries")
    op.drop_table("access_logs")
    op.drop_table("access_allowlist")
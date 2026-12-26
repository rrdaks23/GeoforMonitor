from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET_PLACEHOLDER = "dev-only-insecure-secret"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    app_env: str = "development"
    session_secret_key: str = DEV_SECRET_PLACEHOLDER
    session_ttl_seconds: int = 86400
    admin_ttl_seconds: int = 28800
    admin_passphrase: str = ""

    database_url: str = (
        "postgresql+psycopg://geoforest:geoforest@localhost:5432/geoforest_monitoring_db"
    )
    redis_url: str = "redis://localhost:6379/0"
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:8080"]

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = True
    smtp_timeout_seconds: int = 10
    owner_notify_email: str = ""
    mail_from: str = "geoforest_monitoring@localhost"

    max_csv_upload_bytes: int = 1_048_576
    max_csv_rows: int = 10_000

    s3_endpoint_url: str = ""
    s3_access_key: str = ""
    s3_secret_key: str = ""
    s3_bucket_name: str = "geoforest-monitoring-assets"
    s3_region: str = "us-east-1"

    @field_validator("session_secret_key")
    @classmethod
    def _reject_placeholder_in_production(cls, value: str, info) -> str:
        if info.data.get("app_env") == "production" and value in (
            "",
            DEV_SECRET_PLACEHOLDER,
        ):
            raise ValueError("SESSION_SECRET_KEY must be set to a real secret in production")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
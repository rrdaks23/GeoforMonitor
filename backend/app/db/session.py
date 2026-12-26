from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings


@lru_cache
def _engine(database_url: str):
    return create_engine(database_url, pool_pre_ping=True)


def get_session() -> Iterator[Session]:
    with Session(_engine(get_settings().database_url)) as session:
        yield session
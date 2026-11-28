from functools import lru_cache
from typing import Generator

from fastapi import HTTPException, status
from sqlalchemy import URL, create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


class DatabaseNotConfiguredError(RuntimeError):
    pass


def database_is_configured() -> bool:
    settings = get_settings()
    return bool(settings.mysql_user and settings.mysql_password)


@lru_cache
def get_engine() -> Engine:
    settings = get_settings()
    if not settings.mysql_user or not settings.mysql_password:
        raise DatabaseNotConfiguredError("MySQL credentials are not configured")

    url = URL.create(
        "mysql+pymysql",
        username=settings.mysql_user,
        password=settings.mysql_password,
        host=settings.mysql_host,
        port=settings.mysql_port,
        database=settings.mysql_database,
        query={"charset": "utf8mb4"},
    )
    return create_engine(url, pool_pre_ping=True)


def get_session_factory() -> sessionmaker[Session]:
    return sessionmaker(bind=get_engine(), autoflush=False, autocommit=False)


def get_db() -> Generator[Session, None, None]:
    if not database_is_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Speech history database is not configured",
        )
    db = get_session_factory()()
    try:
        yield db
    finally:
        db.close()

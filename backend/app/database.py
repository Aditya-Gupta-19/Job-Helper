import logging
import os
import socket
from urllib.parse import urlparse

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from app.config import settings

log = logging.getLogger("job_helper")


def _normalize_url(url: str) -> str:
    if not url:
        return url
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+asyncpg://", 1)
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+asyncpg://", 1)
    return url


def _host_reachable(url: str) -> bool:
    try:
        parsed = urlparse(url.replace("postgresql+asyncpg://", "postgresql://"))
        host = parsed.hostname
        port = parsed.port or 5432
        socket.getaddrinfo(host, port, socket.AF_INET)
        return True
    except (socket.gaierror, OSError):
        return False


class Base(DeclarativeBase):
    pass


def _build_engine():
    pg_url = _normalize_url(settings.database_url)
    if pg_url and _host_reachable(pg_url):
        eng = create_async_engine(pg_url, echo=False, pool_pre_ping=True)
        log.info("Database engine: PostgreSQL")
        return eng, "postgresql"

    if pg_url:
        log.warning("PostgreSQL host unreachable (IPv6-only or DNS failure) — using SQLite")

    db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "job_helper_dev.db")
    eng = create_async_engine(f"sqlite+aiosqlite:///{db_path}", echo=False)
    log.info("Database engine: SQLite at %s", db_path)
    return eng, "sqlite"


engine, db_dialect = _build_engine()
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def create_tables():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def check_connection() -> bool:
    try:
        async with engine.connect() as conn:
            from sqlalchemy import text
            await conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


async def get_db():
    async with async_session() as session:
        yield session

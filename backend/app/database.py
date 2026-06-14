"""Database engine, session factory, declarative base and init helpers.

Supports both PostgreSQL (production / docker) and SQLite (local dev fallback)
transparently. ``init_db`` includes a small retry loop so the backend can
start while Postgres is still warming up inside docker-compose.
"""

from __future__ import annotations

import logging
import time
from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import settings

logger = logging.getLogger("uvicorn.error")


def _build_engine():
    """Create the SQLAlchemy engine with driver-appropriate options."""
    # Use the normalised URL so a bare ``postgresql://`` scheme is rewritten
    # to the explicit ``postgresql+psycopg2://`` driver form.
    database_url = settings.database_url

    connect_args: dict = {}
    if database_url.startswith("sqlite"):
        # SQLite needs this to be usable across FastAPI's threadpool.
        connect_args = {"check_same_thread": False}

    return create_engine(
        database_url,
        connect_args=connect_args,
        pool_pre_ping=True,
        future=True,
    )


engine = _build_engine()

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
    class_=Session,
    future=True,
)


class Base(DeclarativeBase):
    """Declarative base class for all ORM models (SQLAlchemy 2.0 style)."""


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a database session and closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db(max_retries: int = 10, delay_seconds: float = 1.5) -> None:
    """Create all tables, retrying while the database is unavailable.

    This is important in docker-compose where the backend may boot before
    Postgres is ready to accept connections.
    """
    # Import models so they are registered on ``Base.metadata`` before create.
    from . import models  # noqa: F401  (side-effect import)

    last_error: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            Base.metadata.create_all(bind=engine)
            logger.info("Database tables ensured (attempt %d).", attempt)
            return
        except OperationalError as exc:  # database not ready yet
            last_error = exc
            logger.warning(
                "Database not ready (attempt %d/%d): %s",
                attempt,
                max_retries,
                exc,
            )
            time.sleep(delay_seconds)

    # Exhausted retries: surface the underlying error.
    raise RuntimeError(
        f"Could not initialise database after {max_retries} attempts"
    ) from last_error

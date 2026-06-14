"""Pytest fixtures.

Provides a TestClient backed by an isolated in-file SQLite database. The
schema is created fresh for every test function and dropped afterwards so
tests are fully isolated and repeatable, with no external services.
"""

from __future__ import annotations

import os
import tempfile
from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def db_engine():
    """Create a temporary on-disk SQLite engine with a fresh schema."""
    fd, path = tempfile.mkstemp(suffix=".db", prefix="test_inventory_")
    os.close(fd)
    url = f"sqlite:///{path}"

    engine = create_engine(
        url,
        connect_args={"check_same_thread": False},
        future=True,
    )
    Base.metadata.create_all(bind=engine)

    try:
        yield engine
    finally:
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
        try:
            os.remove(path)
        except OSError:
            pass


@pytest.fixture()
def client(db_engine) -> Generator[TestClient, None, None]:
    """TestClient with ``get_db`` overridden to use the test database."""
    TestingSessionLocal = sessionmaker(
        bind=db_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        future=True,
    )

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    # Avoid running the real startup init_db (which would touch the app's
    # configured database). The schema is already created on db_engine.
    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


# --------------------------------------------------------------------------- #
# Convenience factory helpers usable from tests.
# --------------------------------------------------------------------------- #
@pytest.fixture()
def make_product(client):
    def _make(**overrides):
        payload = {
            "name": "Test Widget",
            "sku": "TW-001",
            "description": "A test widget",
            "price": 10.00,
            "quantity": 100,
            "low_stock_threshold": 10,
        }
        payload.update(overrides)
        resp = client.post("/products", json=payload)
        assert resp.status_code == 201, resp.text
        return resp.json()

    return _make


@pytest.fixture()
def make_customer(client):
    def _make(**overrides):
        payload = {
            "full_name": "Test Customer",
            "email": "test.customer@example.com",
            "phone": "+1-555-0000",
        }
        payload.update(overrides)
        resp = client.post("/customers", json=payload)
        assert resp.status_code == 201, resp.text
        return resp.json()

    return _make

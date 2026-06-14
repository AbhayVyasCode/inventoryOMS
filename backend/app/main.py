"""FastAPI application entry point.

Run from the ``backend/`` directory with::

    uvicorn app.main:app --reload
"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import init_db
from .routers import customers, dashboard, orders, products


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialise the database (with retry) on startup."""
    init_db()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Production-ready Inventory & Order Management System API. "
        "Manage products, customers and orders with automatic stock "
        "tracking, low-stock alerts and dashboard metrics."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# --------------------------------------------------------------------------- #
# CORS
# --------------------------------------------------------------------------- #
# When a wildcard ("*") is requested we cannot combine the literal "*" origin
# with ``allow_credentials=True`` — browsers block credentialed cross-origin
# requests against a wildcard per the Fetch/CORS spec. Instead we reflect the
# request Origin via ``allow_origin_regex=".*"`` so Starlette echoes the actual
# origin (with ``Vary: Origin``) and credentials continue to work. Explicit
# origin lists are passed through unchanged.
origins = settings.cors_origins
allow_all = origins == ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=[] if allow_all else origins,
    allow_origin_regex=".*" if allow_all else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------------------------------- #
# Routers
# --------------------------------------------------------------------------- #
app.include_router(products.router)
app.include_router(customers.router)
app.include_router(orders.router)
app.include_router(dashboard.router)


# --------------------------------------------------------------------------- #
# System endpoints
# --------------------------------------------------------------------------- #
@app.get("/", tags=["System"], summary="API root")
def read_root() -> dict:
    """Small JSON describing the API and linking to the interactive docs."""
    return {
        "name": settings.PROJECT_NAME,
        "version": "1.0.0",
        "status": "ok",
        "docs": "/docs",
        "openapi": "/openapi.json",
        "health": "/health",
    }


@app.get("/health", tags=["System"], summary="Health check")
def health_check() -> dict:
    """Simple liveness probe."""
    return {"status": "ok"}

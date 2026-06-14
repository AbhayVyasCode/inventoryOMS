"""Application configuration via pydantic-settings.

Reads all configuration from environment variables (or a local .env file)
with sensible defaults so the app runs out-of-the-box for local development.
"""

from __future__ import annotations

from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Strongly-typed application settings.

    Values are read from environment variables. A local ``.env`` file is
    also honoured (useful for development); environment variables take
    precedence over the file.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Database connection string. SQLite is the zero-config local default.
    DATABASE_URL: str = "sqlite:///./inventory.db"

    # Comma-separated list of allowed CORS origins, or "*" for all.
    BACKEND_CORS_ORIGINS: str = "*"

    # Products with quantity <= this threshold are considered "low stock".
    LOW_STOCK_THRESHOLD: int = 10

    # Human-friendly project / API name shown in OpenAPI docs.
    PROJECT_NAME: str = "Inventory & Order Management API"

    @property
    def database_url(self) -> str:
        """Return ``DATABASE_URL`` with an explicit SQLAlchemy driver.

        Managed Postgres providers (e.g. Render) hand out connection strings
        using the bare ``postgresql://`` scheme. SQLAlchemy would default that
        to psycopg2 anyway (psycopg2-binary is installed), but we normalise it
        to the explicit ``postgresql+psycopg2://`` form so the driver choice is
        unambiguous. All other schemes (e.g. ``sqlite``) are returned as-is.
        """
        url = self.DATABASE_URL
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+psycopg2://", 1)
        return url

    @property
    def cors_origins(self) -> List[str]:
        """Parse ``BACKEND_CORS_ORIGINS`` into a list of origins.

        Returns ``["*"]`` when the configured value is ``"*"`` (allow all),
        otherwise a list of trimmed, non-empty origin strings.
        """
        raw = (self.BACKEND_CORS_ORIGINS or "").strip()
        if raw == "" or raw == "*":
            return ["*"]
        return [origin.strip() for origin in raw.split(",") if origin.strip()]


# Single shared settings instance used across the application.
settings = Settings()

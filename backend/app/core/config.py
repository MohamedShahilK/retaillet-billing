"""
Retaillet Application Configuration Module.

This module defines global application settings using Pydantic Settings (v2).
It manages environment variable loading, database connection URLs, API prefixes,
and CORS policies across different deployment environments.

Architecture & Standards:
    - Conforms to Retaillet Backend Standards v1.2.0.
    - Automatic `.env` ingestion with type-safe validation and sensible fallbacks.
    - Asynchronous (`postgresql+asyncpg://`) and synchronous (`postgresql+psycopg2://`) URI generation.
"""

import json
from typing import List, Union
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application Settings Class.

    Manages system-wide runtime configuration, database credentials, server endpoints,
    and cross-origin policies.

    Attributes:
        PROJECT_NAME (str): Application title displayed in OpenAPI Swagger UI.
        ENVIRONMENT (str): Deployment environment ('development', 'staging', 'production').
        DEBUG (bool): Toggles debug logging and verbose error outputs.
        API_V1_STR (str): Root prefix for Version 1 REST API routes.
        POSTGRES_SERVER (str): Hostname or IP address of the PostgreSQL database server.
        POSTGRES_PORT (int): TCP port number of the PostgreSQL database instance.
        POSTGRES_USER (str): Username for database authentication.
        POSTGRES_PASSWORD (str): Password for database authentication.
        POSTGRES_DB (str): Database catalog name.
        DATABASE_URL (str, optional): Explicit asyncpg connection URI.
        SYNC_DATABASE_URL (str, optional): Explicit psycopg2 connection URI.
        CORS_ORIGINS (List[str]): Approved origins allowed to make browser API requests.
    """

    # Application Identification
    PROJECT_NAME: str = "Retaillet Enterprise Billing & POS API"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_STR: str = "/api/v1"

    # PostgreSQL Database Credentials
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "retaillet_db"

    # Explicit Database URIs (Optional; generated dynamically if None)
    DATABASE_URL: Union[str, None] = None
    SYNC_DATABASE_URL: Union[str, None] = None

    # Allowed CORS Origins (Frontend Next.js hostnames)
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, value: Union[str, List[str]]) -> List[str]:
        """
        Parses JSON-encoded strings or comma-delimited strings into a Python list of origins.

        Args:
            value (Union[str, List[str]]): Raw input from environment variable or settings.

        Returns:
            List[str]: Sanitized list of allowed origin URLs.
        """
        if isinstance(value, str):
            if value.startswith("[") and value.endswith("]"):
                try:
                    return json.loads(value)
                except json.JSONDecodeError:
                    pass
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @property
    def async_database_uri(self) -> str:
        """
        Constructs and returns the asynchronous PostgreSQL connection URI using asyncpg.

        Returns:
            str: Connection URI formatted as 'postgresql+asyncpg://user:pass@host:port/db'.
        """
        if self.DATABASE_URL:
            # Normalize prefix to asyncpg dialect if provided as generic postgresql
            if self.DATABASE_URL.startswith("postgresql://"):
                return self.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
            return self.DATABASE_URL
        return (
            f"postgresql+asyncpg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@"
            f"{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    @property
    def sync_database_uri(self) -> str:
        """
        Constructs and returns the synchronous PostgreSQL connection URI using psycopg2.

        Returns:
            str: Connection URI formatted as 'postgresql+psycopg2://user:pass@host:port/db'.
        """
        if self.SYNC_DATABASE_URL:
            return self.SYNC_DATABASE_URL
        if self.DATABASE_URL:
            if self.DATABASE_URL.startswith("postgresql+asyncpg://"):
                return self.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql+psycopg2://", 1)
            elif self.DATABASE_URL.startswith("postgresql://"):
                return self.DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)
        return (
            f"postgresql+psycopg2://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@"
            f"{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    # Configuration container for Pydantic Settings
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


# Singleton instance shared across the entire backend process
settings = Settings()

__all__ = ["Settings", "settings"]

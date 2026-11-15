"""
Retaillet Asynchronous Database Engine & Session Management Module.

Configures the SQLAlchemy 2.0 async engine using asyncpg, defines the async session factory,
provides the declarative base class, and exposes the get_db FastAPI dependency.

Architecture & Concurrency:
    - Connection Pooling: Configured with pool_pre_ping=True to automatically discard dead connections.
    - Session Scope: Per-request AsyncSession lifecycle injected via FastAPI Depends(get_db).
    - Transaction Safety: Automatic commit on normal route execution; automatic rollback on uncaught exceptions.
"""

from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings


# Initialize the asynchronous database engine with connection pooling parameters
engine = create_async_engine(
    settings.async_database_uri,
    echo=settings.DEBUG and settings.ENVIRONMENT == "development",
    future=True,
    pool_pre_ping=True,  # Discards stale or severed TCP connections before handing them to requests
    pool_size=10,        # Base number of pooled persistent database connections
    max_overflow=20,     # Maximum additional burst connections allowed during peak POS traffic
)

# Thread-safe asynchronous session factory bound to the async engine
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,  # Prevents eager attribute expiration after transaction commit
)


class Base(DeclarativeBase):
    """
    SQLAlchemy 2.0 Declarative Base Class.

    All database models inherit from this base class to register their table metadata
    for Alembic migration inspection and schema generation.
    """
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI dependency yielding an isolated asynchronous database session per HTTP request.

    Session Lifecycle:
        1. Opens an AsyncSession from AsyncSessionLocal.
        2. Yields the session to the request handler.
        3. If no unhandled exceptions occurred, commits the active transaction.
        4. If an exception occurred, rolls back all changes to preserve data integrity.
        5. Finally, closes the session to return the connection to the connection pool.

    Yields:
        AsyncSession: An active SQLAlchemy asynchronous database session.

    Raises:
        Exception: Re-raises any exception occurring within the request handler after rollback.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


__all__ = ["engine", "AsyncSessionLocal", "Base", "get_db"]

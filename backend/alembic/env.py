"""
Alembic Database Migration Environment Configuration.

Configures Alembic to execute asynchronous schema migrations with SQLAlchemy 2.0
and asyncpg, registering all model metadata from app.models.

Architecture & Execution:
    - Offline Mode: Generates raw SQL migration scripts without an active database connection.
    - Online Mode: Establishes an asynchronous connection via `async_engine_from_config`
      and invokes `run_sync` inside an asyncio event loop to execute migrations safely.
"""

import asyncio
from logging.config import fileConfig
import sys
from pathlib import Path

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

# Ensure the backend root directory is in Python's sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.config import settings
from app.models import Base

# Alembic Config object providing access to values in alembic.ini
config = context.config

# Interpret the config file for standard Python logging
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Target model metadata for autogenerate inspection
target_metadata = Base.metadata

# Inject the dynamic asynchronous database connection URI from application settings
config.set_main_option("sqlalchemy.url", settings.async_database_uri)


def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode.

    Configures the context with just a URL and not an Engine, allowing the generation
    of static SQL scripts without establishing a live network socket to PostgreSQL.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    """
    Helper function executing migrations synchronously within a run_sync block.

    Args:
        connection (Connection): Synchronous connection wrapper passed from asyncpg.
    """
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_type=True,  # Enables type comparison (e.g. VARCHAR length changes)
    )

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """
    Creates an asynchronous engine and runs database migrations using run_sync.
    """
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = settings.async_database_uri

    # Create null-pooled async engine for short-lived migration operations
    connectable = async_engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    """
    Run migrations in 'online' mode.

    Creates an asyncio event loop to execute the asynchronous migration runner.
    """
    asyncio.run(run_async_migrations())


# Route to offline or online execution based on Alembic CLI invocation flags
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

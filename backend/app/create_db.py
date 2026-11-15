"""
Retaillet Automatic Database Initialization Script.

Connects to the default PostgreSQL maintenance database ('postgres') and programmatically
creates 'retaillet_db' if it does not yet exist. Eliminates the need to have 'psql' in Windows PATH.

Usage:
    python -m app.create_db
"""

import asyncio
import sys
import asyncpg
from app.core.config import settings


async def create_database_if_not_exists() -> None:
    """
    Connects to PostgreSQL server and creates the target database if not present.
    """
    target_db = settings.POSTGRES_DB
    user = settings.POSTGRES_USER
    password = settings.POSTGRES_PASSWORD
    host = settings.POSTGRES_SERVER
    port = settings.POSTGRES_PORT

    print(f"[*] Connecting to PostgreSQL at {host}:{port} as user '{user}'...")

    try:
        # Connect to the default maintenance catalog 'postgres'
        conn = await asyncpg.connect(
            user=user,
            password=password,
            host=host,
            port=port,
            database="postgres",
            timeout=5.0,
        )
    except Exception as exc:
        print("\n[!] Could not connect to PostgreSQL server.")
        print(f"    Error: {exc}")
        print("\nPossible fixes:")
        print("  1. Make sure PostgreSQL service is running:")
        print("     - On Windows: Open Services (services.msc) and start 'postgresql-x64-18' (or your installed version).")
        print("     - Or run: net start postgresql-x64-18 (in an Administrator Command Prompt).")
        print("     - Or start Docker: docker run --name retaillet-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16-alpine")
        print("  2. Verify your credentials in backend/.env match your PostgreSQL installation.")
        sys.exit(1)

    try:
        # Check if database already exists
        exists = await conn.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = $1", target_db
        )

        if exists:
            print(f"[+] Database '{target_db}' already exists. Nothing to create.")
        else:
            print(f"[*] Creating database '{target_db}'...")
            # CREATE DATABASE cannot be executed inside a transaction block
            await conn.execute(f'CREATE DATABASE "{target_db}"')
            print(f"[+] Database '{target_db}' successfully created!")
    finally:
        await conn.close()


if __name__ == "__main__":
    try:
        asyncio.run(create_database_if_not_exists())
    except KeyboardInterrupt:
        print("\nOperation cancelled.")
        sys.exit(1)

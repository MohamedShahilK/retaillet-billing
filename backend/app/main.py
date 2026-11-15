"""
Retaillet Enterprise Billing & POS Backend Main Application.

Initializes the FastAPI application instance, configures CORS middleware,
mounts API v1 routes, and exposes system health check endpoints.

Architecture & Conformance:
    - Conforms to Retaillet Backend Standards v1.2.0 (STANDARDS.md Section 10).
    - Exposes interactive OpenAPI Swagger documentation at `/docs` and ReDoc at `/redoc`.
    - Automated CORS policy configuration matching Next.js frontend local/production origins.
"""

from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.v1.api_router import api_router
from app.core.config import settings
from app.core.database import engine

# Initialize FastAPI application instance with OpenAPI metadata
app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Production-grade RESTful API backend for Retaillet Enterprise Billing, "
        "Point of Sale (POS), and Multi-Branch Inventory Management."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# Configure Cross-Origin Resource Sharing (CORS) for Next.js frontend clients
if settings.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.get(
    "/health",
    tags=["System Health"],
    summary="Health Check & Database Probe",
    description="Validates that the API service is alive and actively tests the live PostgreSQL database connection.",
    status_code=status.HTTP_200_OK,
)
async def health_check():
    """
    HTTP GET endpoint for frontend health monitoring, load balancers, and container probes.
    Actively executes a lightweight 'SELECT 1' test query against the PostgreSQL connection pool.

    Returns:
        JSONResponse: Operational status of both the FastAPI server and PostgreSQL database.
    """
    db_connected = False
    db_error = None
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
            db_connected = True
    except Exception as exc:
        db_connected = False
        db_error = str(exc)

    return JSONResponse(
        content={
            "status": "healthy" if db_connected else "degraded",
            "backend": "connected",
            "database": "connected" if db_connected else "disconnected",
            "database_error": db_error,
            "service": settings.PROJECT_NAME,
            "version": "1.0.0",
            "environment": settings.ENVIRONMENT,
        }
    )


# Mount Version 1 REST API routers under /api/v1
app.include_router(api_router, prefix=settings.API_V1_STR)


if __name__ == "__main__":
    import uvicorn

    # Launch local Uvicorn development server
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)

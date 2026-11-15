"""
Retaillet API Version 1 Router Aggregator.

Consolidates all modular resource routers under the /api/v1 root path:
    - /dashboard -> Executive KPI analytics & time-series
    - /products  -> Catalog CRUD, taxonomy & low-stock monitoring
    - /invoices  -> POS checkout, receipt generation & historical queries
    - /customers -> CRM directory, contact lookup & ledger balances
    - /stock     -> Shrinkage adjustments & inter-branch logistics transfers
"""

from fastapi import APIRouter

from app.api.v1.endpoints.dashboard import router as dashboard_router
from app.api.v1.endpoints.products import router as products_router
from app.api.v1.endpoints.invoices import router as invoices_router
from app.api.v1.endpoints.customers import router as customers_router
from app.api.v1.endpoints.stock import router as stock_router

# Root router for API version 1
api_router = APIRouter()

# Mount all endpoint routers
api_router.include_router(dashboard_router)
api_router.include_router(products_router)
api_router.include_router(invoices_router)
api_router.include_router(customers_router)
api_router.include_router(stock_router)

__all__ = ["api_router"]

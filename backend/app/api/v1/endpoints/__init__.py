"""
Retaillet API Version 1 Modular Endpoints Package.

Contains route definitions for Dashboard, Products, Invoices, Customers, and Stock Operations.
"""

from app.api.v1.endpoints.dashboard import router as dashboard_router
from app.api.v1.endpoints.products import router as products_router
from app.api.v1.endpoints.invoices import router as invoices_router
from app.api.v1.endpoints.customers import router as customers_router
from app.api.v1.endpoints.stock import router as stock_router

__all__ = [
    "dashboard_router",
    "products_router",
    "invoices_router",
    "customers_router",
    "stock_router",
]

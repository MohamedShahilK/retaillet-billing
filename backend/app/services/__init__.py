"""
Retaillet Business Services Registry.

Exposes domain logic services for Dashboards, Invoicing & POS Billing, and Inventory Stock.
Provides singleton instances for injection into API endpoints.
"""

from app.services.dashboard_service import DashboardService, dashboard_service
from app.services.billing_service import BillingService, billing_service
from app.services.inventory_service import InventoryService, inventory_service

__all__ = [
    "DashboardService",
    "dashboard_service",
    "BillingService",
    "billing_service",
    "InventoryService",
    "inventory_service",
]

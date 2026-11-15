"""
Retaillet Pydantic Schemas Registry.

Central export module for all request DTOs, response schemas, and analytical data structures.
Organized into domain packages for Product, Customer, Billing/POS, Stock Operations, and Dashboards.
"""

from app.schemas.product import (
    CategoryBase,
    CategoryCreate,
    CategoryUpdate,
    CategoryRead,
    BrandBase,
    BrandCreate,
    BrandRead,
    UnitBase,
    UnitCreate,
    UnitRead,
    WarrantyBase,
    WarrantyCreate,
    WarrantyRead,
    ProductBase,
    ProductCreate,
    ProductUpdate,
    ProductRead,
)
from app.schemas.customer import (
    CustomerBase,
    CustomerCreate,
    CustomerUpdate,
    CustomerRead,
)
from app.schemas.billing import (
    PaymentBase,
    PaymentCreate,
    PaymentRead,
    InvoiceItemBase,
    InvoiceItemCreate,
    InvoiceItemRead,
    InvoiceCreate,
    InvoiceRead,
)
from app.schemas.stock import (
    StockAdjustmentBase,
    StockAdjustmentCreate,
    StockAdjustmentRead,
    StockTransferBase,
    StockTransferCreate,
    StockTransferRead,
)
from app.schemas.dashboard import (
    DashboardKPIResponse,
    SalesPurchasePoint,
    SalesPurchaseAnalyticsResponse,
    OverallInfoResponse,
    CustomerSegment,
    CustomerOverviewResponse,
)

__all__ = [
    # Taxonomy & Catalog
    "CategoryBase",
    "CategoryCreate",
    "CategoryUpdate",
    "CategoryRead",
    "BrandBase",
    "BrandCreate",
    "BrandRead",
    "UnitBase",
    "UnitCreate",
    "UnitRead",
    "WarrantyBase",
    "WarrantyCreate",
    "WarrantyRead",
    "ProductBase",
    "ProductCreate",
    "ProductUpdate",
    "ProductRead",
    # CRM & Customers
    "CustomerBase",
    "CustomerCreate",
    "CustomerUpdate",
    "CustomerRead",
    # Invoicing, POS & Payments
    "PaymentBase",
    "PaymentCreate",
    "PaymentRead",
    "InvoiceItemBase",
    "InvoiceItemCreate",
    "InvoiceItemRead",
    "InvoiceCreate",
    "InvoiceRead",
    # Warehouse & Stock Operations
    "StockAdjustmentBase",
    "StockAdjustmentCreate",
    "StockAdjustmentRead",
    "StockTransferBase",
    "StockTransferCreate",
    "StockTransferRead",
    # Executive Analytics & Dashboards
    "DashboardKPIResponse",
    "SalesPurchasePoint",
    "SalesPurchaseAnalyticsResponse",
    "OverallInfoResponse",
    "CustomerSegment",
    "CustomerOverviewResponse",
]

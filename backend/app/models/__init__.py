"""
Retaillet Database Models Registry Module.

This module acts as the central catalog for all SQLAlchemy 2.0 ORM entities across the
Retaillet platform. By importing all model classes into this centralized package namespace,
Alembic migrations and the SQLAlchemy declarative engine can accurately introspect the
entire relational schema via Base.metadata.

Architecture & Conformance:
    - Conforms to Retaillet Backend Standards v1.2.0 (STANDARDS.md Section 10).
    - Modern SQLAlchemy 2.0 declarative style with type-annotated Mapped attributes.
    - PostgreSQL 14+ compatible with native UUID v4 keys and timezone-aware timestamps.

Model Domains:
    - Foundations: Base, UUIDMixin, TimestampMixin
    - Catalog: Product, Category, Brand, Unit, VariantAttribute, Warranty
    - CRM: Customer
    - Supply Chain: Supplier
    - Transactions & POS: Invoice, InvoiceItem, Payment
    - Warehouse & Inventory: StockAdjustment, StockTransfer
"""

from app.models.base import Base, TimestampMixin, UUIDMixin
from app.models.product import (
    Product,
    Category,
    Brand,
    Unit,
    VariantAttribute,
    Warranty,
)
from app.models.customer import Customer
from app.models.supplier import Supplier
from app.models.billing import Invoice, InvoiceItem, Payment
from app.models.stock import StockAdjustment, StockTransfer

# Explicit export of all entity classes for IDE auto-completion and Alembic metadata indexing
__all__ = [
    # Declarative Foundations & Mixins
    "Base",
    "UUIDMixin",
    "TimestampMixin",
    # Product Taxonomy & Catalog
    "Product",
    "Category",
    "Brand",
    "Unit",
    "VariantAttribute",
    "Warranty",
    # Customer Relationship Management
    "Customer",
    # Vendor & Supplier Management
    "Supplier",
    # Sales Invoicing & Point of Sale
    "Invoice",
    "InvoiceItem",
    "Payment",
    # Stock Operations & Warehouse Logistics
    "StockAdjustment",
    "StockTransfer",
]

"""
Retaillet Product Catalog & Inventory Models.

Defines the entity-relationship models for Products, Categories, Brands, Units,
Variant Attributes, and Warranties within the Retaillet platform.

Key Capabilities:
    - Hierarchical Category taxonomy with self-referencing parent/child trees.
    - Manufacturer brand tracking for vendor reconciliation.
    - Fractional and whole measurement unit support (Pieces vs. Kilograms/Liters).
    - Serialized and policy-based warranty coverage tracking.
    - Low-stock threshold triggers for automated inventory replenishment.
"""

from decimal import Decimal
from typing import List, Optional
import uuid
from sqlalchemy import Boolean, ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Category(Base, UUIDMixin, TimestampMixin):
    """
    Product Category Model.

    Represents a taxonomy tier for product categorization. Supports arbitrary nesting
    through a self-referential parent/children relationship.

    Attributes:
        name (str): Display name of the category (e.g., 'Beverages', 'Laptops').
        code (str): Unique business identifier code (e.g., 'CAT-BEV-01').
        description (str, optional): Narrative description of products in this category.
        parent_id (UUID, optional): Self-referencing foreign key pointing to the parent category.
        is_active (bool): Flag indicating if the category is currently operational.
        parent (Category): Eager or lazy relationship to the parent Category entity.
        children (List[Category]): List of direct subcategories.
        products (List[Product]): Products assigned directly to this category.
    """
    __tablename__ = "categories"

    # Category display name (indexed for catalog search)
    name: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    # Unique code for POS quick search and external ERP synchronization
    code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    # Optional detailed descriptive text
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Parent category foreign key (null for top-level root categories)
    parent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("categories.id", ondelete="SET NULL"),
        nullable=True,
    )
    # Status toggle
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Self-referential hierarchy mappings
    parent: Mapped[Optional["Category"]] = relationship(
        "Category", remote_side="Category.id", back_populates="children"
    )
    children: Mapped[List["Category"]] = relationship(
        "Category", back_populates="parent"
    )

    # Associated catalog products
    products: Mapped[List["Product"]] = relationship(
        "Product", back_populates="category"
    )


class Brand(Base, UUIDMixin, TimestampMixin):
    """
    Product Manufacturer / Brand Model.

    Identifies the manufacturer or corporate brand associated with a product line.

    Attributes:
        name (str): Brand trade name (e.g., 'Sony', 'Nestle', 'Apple').
        code (str): Unique brand code (e.g., 'BRD-SNY').
        description (str, optional): Background or distributor notes.
        is_active (bool): Operational status flag.
        products (List[Product]): Products manufactured under this brand.
    """
    __tablename__ = "brands"

    # Commercial brand name
    name: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    # Unique brand acronym or SKU prefix
    code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    # Optional descriptive narrative
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Active availability status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Products belonging to this brand
    products: Mapped[List["Product"]] = relationship(
        "Product", back_populates="brand"
    )


class Unit(Base, UUIDMixin, TimestampMixin):
    """
    Measurement Unit Model.

    Defines standard metric or imperial measurement units (e.g., Pieces, Kilograms, Liters).

    Attributes:
        name (str): Full unit title (e.g., 'Kilograms', 'Pieces', 'Carton').
        short_code (str): Short abbreviation shown on POS receipts (e.g., 'kg', 'pcs', 'ctn').
        allow_decimal (bool): Whether sales can be fractional (e.g., True for 1.75 kg, False for 2 pieces).
        is_active (bool): Operational status flag.
        products (List[Product]): Products measured using this unit.
    """
    __tablename__ = "units"

    # Formal unit name
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    # Short receipt symbol (e.g. 'kg', 'pcs')
    short_code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False)
    # Precision control: prevents selling 0.5 pieces of hardware
    allow_decimal: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # Operational status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Associated products
    products: Mapped[List["Product"]] = relationship(
        "Product", back_populates="unit"
    )


class VariantAttribute(Base, UUIDMixin, TimestampMixin):
    """
    Product Variant Attribute Model.

    Defines product variations such as color, storage, dimensions, or size.

    Attributes:
        name (str): Attribute identifier (e.g., 'Storage Capacity', 'Color', 'Screen Size').
        values (str, optional): Predefined list of allowable values in JSON or comma-separated format.
        is_active (bool): Operational status flag.
    """
    __tablename__ = "variant_attributes"

    # Attribute title
    name: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    # Permitted values configuration (e.g., '128GB, 256GB, 512GB')
    values: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Comma-separated or JSON list of allowable attribute values.",
    )
    # Operational status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Warranty(Base, UUIDMixin, TimestampMixin):
    """
    Warranty Policy Model.

    Defines standard service warranties attached to sold merchandise.

    Attributes:
        name (str): Policy name (e.g., '1 Year Manufacturer Limited Warranty').
        duration_months (int): Coverage duration in calendar months.
        terms_conditions (str, optional): Legal conditions and claim criteria.
        is_active (bool): Operational status flag.
        products (List[Product]): Products covered under this warranty policy.
    """
    __tablename__ = "warranties"

    # Warranty policy name
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    # Duration in whole calendar months
    duration_months: Mapped[int] = mapped_column(default=12, nullable=False)
    # Detailed coverage terms and exclusion clauses
    terms_conditions: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Operational status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Products protected by this warranty
    products: Mapped[List["Product"]] = relationship(
        "Product", back_populates="warranty"
    )


class Product(Base, UUIDMixin, TimestampMixin):
    """
    Core Product Inventory Entity.

    Represents a sellable catalog SKU. Maintains real-time on-hand stock quantities,
    cost and selling prices, tax rates, and foreign references to taxonomy dimensions.

    Attributes:
        store_id (UUID): Multi-tenant or branch outlet identifier owning this catalog item.
        sku (str): Stock Keeping Unit (unique enterprise alphanumeric identifier).
        barcode (str, optional): Barcode string scanned at POS (UPC, EAN-13, QR).
        name (str): Marketing or product display title.
        description (str, optional): Extended technical or consumer specification text.
        category_id (UUID, optional): Foreign key to the Category table.
        brand_id (UUID, optional): Foreign key to the Brand table.
        unit_id (UUID, optional): Foreign key to the Unit table.
        warranty_id (UUID, optional): Foreign key to the Warranty table.
        cost_price (Decimal): Acquisition wholesale cost per unit (used for COGS calculation).
        selling_price (Decimal): Retail shelf price before taxes and discounts.
        tax_rate (Decimal): Standard applicable percentage tax rate (e.g. 5.00 for 5% VAT/GST).
        current_stock (Decimal): Real-time on-hand stock units available in store.
        low_stock_threshold (Decimal): Minimum inventory balance that triggers replenishment warnings.
        is_active (bool): Whether the item is available for sale at POS terminals.
        category (Category): Related category entity.
        brand (Brand): Related brand entity.
        unit (Unit): Related measurement unit entity.
        warranty (Warranty): Related warranty entity.
        invoice_items (List[InvoiceItem]): Historical sales line items for this product.
        stock_adjustments (List[StockAdjustment]): Audit history of manual stock adjustments.
        stock_transfers (List[StockTransfer]): Inter-branch transfers involving this product.
    """
    __tablename__ = "products"

    # Multi-tenant outlet identifier
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
        default=uuid.uuid4,
        doc="Tenant or outlet store identifier.",
    )
    # Unique SKU code
    sku: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    # POS barcode number
    barcode: Mapped[Optional[str]] = mapped_column(String(128), unique=True, nullable=True, index=True)
    # Commercial product title
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    # Detailed product narrative
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Foreign key references
    category_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    brand_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("brands.id", ondelete="SET NULL"), nullable=True
    )
    unit_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("units.id", ondelete="SET NULL"), nullable=True
    )
    warranty_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("warranties.id", ondelete="SET NULL"), nullable=True
    )

    # Financial & stock columns
    cost_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Acquisition cost per unit for calculating COGS."
    )
    selling_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Standard retail selling price before tax."
    )
    tax_rate: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), default=Decimal("0.00"), nullable=False,
        doc="Applicable tax percentage rate (e.g. 5.00 for 5%)."
    )
    current_stock: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Current on-hand physical stock quantity."
    )
    low_stock_threshold: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("5.00"), nullable=False,
        doc="Threshold below which low-stock notifications fire."
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False,
        doc="Active status controlling POS availability."
    )

    # Relational navigation properties
    category: Mapped[Optional["Category"]] = relationship("Category", back_populates="products")
    brand: Mapped[Optional["Brand"]] = relationship("Brand", back_populates="products")
    unit: Mapped[Optional["Unit"]] = relationship("Unit", back_populates="products")
    warranty: Mapped[Optional["Warranty"]] = relationship("Warranty", back_populates="products")

    # Transaction and audit relationships
    invoice_items: Mapped[List["InvoiceItem"]] = relationship("InvoiceItem", back_populates="product")
    stock_adjustments: Mapped[List["StockAdjustment"]] = relationship("StockAdjustment", back_populates="product")
    stock_transfers: Mapped[List["StockTransfer"]] = relationship("StockTransfer", back_populates="product")


__all__ = ["Category", "Brand", "Unit", "VariantAttribute", "Warranty", "Product"]

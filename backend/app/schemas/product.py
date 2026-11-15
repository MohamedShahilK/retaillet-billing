"""
Retaillet Product, Category, Brand, Unit & Warranty Pydantic Schemas.

Defines request and response Data Transfer Objects (DTOs) with strict Pydantic v2 validation
for catalog items, taxonomy categories, manufacturer brands, measurement units, and warranties.

Architecture & Validation:
    - Separation of Concerns: Distinct schemas for Creation, Updates, and Serialization.
    - Strict Bounds: Non-negative price constraints, bounded tax rates (0-100%).
    - ORM Compatibility: ConfigDict(from_attributes=True) for seamless SQLAlchemy model conversion.
"""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field


# -----------------------------------------------------------------------------
# Category Schemas
# -----------------------------------------------------------------------------
class CategoryBase(BaseModel):
    """
    Base attributes common to all Category schemas.
    """
    name: str = Field(..., max_length=128, description="Category name (e.g., Electronics)")
    code: str = Field(..., max_length=64, description="Unique category business code (e.g., CAT-ELEC)")
    description: Optional[str] = Field(None, description="Detailed category narrative")
    parent_id: Optional[uuid.UUID] = Field(None, description="Optional parent category UUID for nested taxonomy")
    is_active: bool = Field(True, description="Active status indicator")


class CategoryCreate(CategoryBase):
    """
    Schema for creating a new product taxonomy category.
    """
    pass


class CategoryUpdate(BaseModel):
    """
    Schema for updating an existing category (all fields optional).
    """
    name: Optional[str] = Field(None, max_length=128, description="Updated category name")
    code: Optional[str] = Field(None, max_length=64, description="Updated unique category code")
    description: Optional[str] = Field(None, description="Updated category description")
    parent_id: Optional[uuid.UUID] = Field(None, description="Updated parent category UUID")
    is_active: Optional[bool] = Field(None, description="Updated active status")


class CategoryRead(CategoryBase):
    """
    Schema for serializing a Category entity in API responses.
    """
    id: uuid.UUID = Field(..., description="Unique category UUID")
    created_at: datetime = Field(..., description="Record creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Record last update timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Brand Schemas
# -----------------------------------------------------------------------------
class BrandBase(BaseModel):
    """
    Base attributes common to all Brand schemas.
    """
    name: str = Field(..., max_length=128, description="Manufacturer brand name (e.g., Apple, Samsung)")
    code: str = Field(..., max_length=64, description="Unique brand code (e.g., BRD-APL)")
    description: Optional[str] = Field(None, description="Brand manufacturer description")
    is_active: bool = Field(True, description="Active status indicator")


class BrandCreate(BrandBase):
    """
    Schema for creating a new Brand entity.
    """
    pass


class BrandRead(BrandBase):
    """
    Schema for serializing a Brand entity in API responses.
    """
    id: uuid.UUID = Field(..., description="Unique brand UUID")
    created_at: datetime = Field(..., description="Record creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Record last update timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Unit Schemas
# -----------------------------------------------------------------------------
class UnitBase(BaseModel):
    """
    Base attributes common to all Unit schemas.
    """
    name: str = Field(..., max_length=64, description="Measurement unit title (e.g., Pieces, Kilograms)")
    short_code: str = Field(..., max_length=16, description="Abbreviation printed on receipts (e.g., pc, kg)")
    allow_decimal: bool = Field(False, description="Whether sales can be fractional numbers")
    is_active: bool = Field(True, description="Active status indicator")


class UnitCreate(UnitBase):
    """
    Schema for creating a new measurement unit.
    """
    pass


class UnitRead(UnitBase):
    """
    Schema for serializing a Unit entity in API responses.
    """
    id: uuid.UUID = Field(..., description="Unique measurement unit UUID")
    created_at: datetime = Field(..., description="Record creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Record last update timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Warranty Schemas
# -----------------------------------------------------------------------------
class WarrantyBase(BaseModel):
    """
    Base attributes common to all Warranty schemas.
    """
    name: str = Field(..., max_length=128, description="Warranty policy title")
    duration_months: int = Field(12, ge=0, description="Duration in calendar months")
    terms_conditions: Optional[str] = Field(None, description="Detailed legal coverage terms")
    is_active: bool = Field(True, description="Active policy indicator")


class WarrantyCreate(WarrantyBase):
    """
    Schema for creating a new warranty policy.
    """
    pass


class WarrantyRead(WarrantyBase):
    """
    Schema for serializing a Warranty entity in API responses.
    """
    id: uuid.UUID = Field(..., description="Unique warranty policy UUID")
    created_at: datetime = Field(..., description="Record creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Record last update timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Product Schemas
# -----------------------------------------------------------------------------
class ProductBase(BaseModel):
    """
    Base attributes common to all Product schemas.
    """
    store_id: Optional[uuid.UUID] = Field(None, description="Target retail store outlet UUID")
    sku: str = Field(..., max_length=64, description="Stock Keeping Unit (Unique Identifier)")
    barcode: Optional[str] = Field(None, max_length=128, description="EAN/UPC barcode number")
    name: str = Field(..., max_length=255, description="Product title/name")
    description: Optional[str] = Field(None, description="Detailed product description")
    category_id: Optional[uuid.UUID] = Field(None, description="Foreign key to category")
    brand_id: Optional[uuid.UUID] = Field(None, description="Foreign key to brand")
    unit_id: Optional[uuid.UUID] = Field(None, description="Foreign key to measurement unit")
    warranty_id: Optional[uuid.UUID] = Field(None, description="Foreign key to warranty policy")
    cost_price: Decimal = Field(default=Decimal("0.00"), ge=0, description="Acquisition wholesale cost price")
    selling_price: Decimal = Field(default=Decimal("0.00"), ge=0, description="Customer retail selling price")
    tax_rate: Decimal = Field(default=Decimal("0.00"), ge=0, le=100, description="Applicable tax percentage")
    current_stock: Decimal = Field(default=Decimal("0.00"), description="Current units on hand")
    low_stock_threshold: Decimal = Field(default=Decimal("5.00"), ge=0, description="Minimum stock warning trigger")
    is_active: bool = Field(True, description="Whether product is available for sale at POS")


class ProductCreate(ProductBase):
    """
    Schema for creating a new catalog product item.
    """
    pass


class ProductUpdate(BaseModel):
    """
    Schema for updating an existing product (all fields optional).
    """
    store_id: Optional[uuid.UUID] = Field(None, description="Updated store outlet UUID")
    sku: Optional[str] = Field(None, max_length=64, description="Updated SKU code")
    barcode: Optional[str] = Field(None, max_length=128, description="Updated barcode")
    name: Optional[str] = Field(None, max_length=255, description="Updated name")
    description: Optional[str] = Field(None, description="Updated description")
    category_id: Optional[uuid.UUID] = Field(None, description="Updated category UUID")
    brand_id: Optional[uuid.UUID] = Field(None, description="Updated brand UUID")
    unit_id: Optional[uuid.UUID] = Field(None, description="Updated unit UUID")
    warranty_id: Optional[uuid.UUID] = Field(None, description="Updated warranty UUID")
    cost_price: Optional[Decimal] = Field(None, ge=0, description="Updated cost price")
    selling_price: Optional[Decimal] = Field(None, ge=0, description="Updated selling price")
    tax_rate: Optional[Decimal] = Field(None, ge=0, le=100, description="Updated tax rate")
    current_stock: Optional[Decimal] = Field(None, description="Updated physical stock count")
    low_stock_threshold: Optional[Decimal] = Field(None, ge=0, description="Updated warning threshold")
    is_active: Optional[bool] = Field(None, description="Updated active status")


class ProductRead(ProductBase):
    """
    Schema for serializing a Product entity in API responses with nested taxonomy entities.
    """
    id: uuid.UUID = Field(..., description="Unique product UUID")
    created_at: datetime = Field(..., description="Record creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Record last update timestamp (UTC)")

    category: Optional[CategoryRead] = Field(None, description="Associated Category entity")
    brand: Optional[BrandRead] = Field(None, description="Associated Brand entity")
    unit: Optional[UnitRead] = Field(None, description="Associated Unit entity")
    warranty: Optional[WarrantyRead] = Field(None, description="Associated Warranty entity")

    model_config = ConfigDict(from_attributes=True)


__all__ = [
    "CategoryBase", "CategoryCreate", "CategoryUpdate", "CategoryRead",
    "BrandBase", "BrandCreate", "BrandRead",
    "UnitBase", "UnitCreate", "UnitRead",
    "WarrantyBase", "WarrantyCreate", "WarrantyRead",
    "ProductBase", "ProductCreate", "ProductUpdate", "ProductRead",
]

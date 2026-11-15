"""
Retaillet Stock Operations & Transfer Pydantic Schemas.

Defines schemas for stock adjustments (shrinkage, loss, discrepancies)
and inter-branch stock transfers.

Architecture & Validation:
    - Delta Flexibility: Quantity adjustments allow positive additions (surplus) and negative write-offs (shrinkage).
    - Transfer Integrity: Transfer creation enforces positive non-zero quantities (gt=0).
    - Full Workflow Visibility: StockTransferRead tracks status ('PENDING', 'IN_TRANSIT', 'COMPLETED').
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field


# -----------------------------------------------------------------------------
# Stock Adjustment Schemas
# -----------------------------------------------------------------------------
class StockAdjustmentBase(BaseModel):
    """
    Base attributes common to all StockAdjustment schemas.
    """
    store_id: Optional[uuid.UUID] = Field(None, description="Outlet store UUID")
    product_id: uuid.UUID = Field(..., description="Target catalog product UUID")
    quantity_adjusted: Decimal = Field(
        ...,
        description="Quantity delta (positive to increase stock, negative for write-off)",
    )
    reason: str = Field(
        ...,
        max_length=64,
        description="Reason code: 'DAMAGE', 'EXPIRY', 'DISCREPANCY', 'RETURN', 'AUDIT'",
    )
    notes: Optional[str] = Field(None, description="Detailed operational justification")
    adjusted_by: Optional[str] = Field(
        "Store Manager", max_length=128, description="Operator identity logging adjustment"
    )


class StockAdjustmentCreate(StockAdjustmentBase):
    """
    Schema for recording a physical inventory adjustment.
    """
    pass


class StockAdjustmentRead(StockAdjustmentBase):
    """
    Schema for serializing a StockAdjustment record in API responses.
    """
    id: uuid.UUID = Field(..., description="Unique adjustment UUID")
    created_at: datetime = Field(..., description="Log timestamp (UTC)")
    updated_at: datetime = Field(..., description="Last modification timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Stock Transfer Schemas
# -----------------------------------------------------------------------------
class StockTransferBase(BaseModel):
    """
    Base attributes for requesting an inter-branch inventory transfer.
    """
    source_store_id: uuid.UUID = Field(..., description="Originating warehouse/store UUID")
    destination_store_id: uuid.UUID = Field(..., description="Destination store UUID")
    product_id: uuid.UUID = Field(..., description="Catalog product UUID being relocated")
    quantity: Decimal = Field(..., gt=0, description="Quantity to transfer (must be > 0)")
    transferred_by: Optional[str] = Field(None, max_length=128, description="Operator authorizing departure")
    notes: Optional[str] = Field(None, description="Carrier, waybill, or logistics instructions")


class StockTransferCreate(StockTransferBase):
    """
    Schema for initiating an inter-branch transfer manifest.
    """
    pass


class StockTransferRead(StockTransferBase):
    """
    Schema for serializing a StockTransfer manifest with tracking details.
    """
    id: uuid.UUID = Field(..., description="Unique transfer UUID")
    transfer_number: str = Field(..., description="Human-readable tracking manifest code (e.g. TRF-20261115-A1B2C3)")
    status: str = Field(..., description="Workflow state: 'PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED'")
    transferred_by: Optional[str] = Field(None, description="Originating operator name")
    received_by: Optional[str] = Field(None, description="Receiving operator name")
    transfer_date: Optional[datetime] = Field(None, description="Departure timestamp (UTC)")
    received_date: Optional[datetime] = Field(None, description="Delivery acceptance timestamp (UTC)")
    created_at: datetime = Field(..., description="Manifest creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Last modification timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


__all__ = [
    "StockAdjustmentBase", "StockAdjustmentCreate", "StockAdjustmentRead",
    "StockTransferBase", "StockTransferCreate", "StockTransferRead",
]

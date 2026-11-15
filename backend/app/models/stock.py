"""
Retaillet Inventory Stock Operations & Auditing Models.

Defines StockAdjustment and StockTransfer entities for tracking inventory write-offs,
loss prevention, store-to-store transfers, and inventory balance reconciliations.

Key Capabilities:
    - Shrinkage and discrepancy tracking with standardized business reason codes.
    - Full operator audit trails recording which user logged an inventory delta.
    - Inter-branch stock transfer manifests with shipping and receiving dates.
    - Lifecycle tracking for inventory in-transit between warehouse branches.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional
import uuid
from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class StockAdjustment(Base, UUIDMixin, TimestampMixin):
    """
    Inventory Stock Adjustment Audit Entity.

    Records physical inventory count reconciliations, shrinkage losses, damaged goods write-offs,
    and returns to inventory balance.

    Attributes:
        store_id (UUID): Multi-tenant or retail store outlet where the inventory delta occurred.
        product_id (UUID): Foreign key to the adjusted Product.
        quantity_adjusted (Decimal): Difference delta (positive to increase stock, negative for write-offs).
        reason (str): Standardized categorization ('DAMAGE', 'EXPIRY', 'DISCREPANCY', 'RETURN', 'AUDIT').
        notes (str, optional): Narrative explaining the discrepancy reason in detail.
        adjusted_by (str): Name or ID of the manager or cashier authorizing the adjustment.
        product (Product): Related catalog product entity.
    """
    __tablename__ = "stock_adjustments"

    # Multi-tenant outlet identifier
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
        default=uuid.uuid4,
        doc="Store outlet where the adjustment occurred.",
    )
    # Catalog product reference
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Target product identifier.",
    )
    # Stock delta
    quantity_adjusted: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        doc="Adjustment delta: positive for surplus additions, negative for write-offs.",
    )
    # Reason code
    reason: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
        index=True,
        doc="Standard reason code: 'DAMAGE', 'EXPIRY', 'DISCREPANCY', 'RETURN', 'AUDIT'.",
    )
    # Explanatory remarks
    notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True,
        doc="Detailed operational notes explaining adjustment justification."
    )
    # Responsible staff member
    adjusted_by: Mapped[str] = mapped_column(
        String(128),
        default="System Administrator",
        nullable=False,
        doc="Operator or staff member logging the adjustment.",
    )

    # Relationship
    product: Mapped["Product"] = relationship("Product", back_populates="stock_adjustments")


class StockTransfer(Base, UUIDMixin, TimestampMixin):
    """
    Inter-Branch Inventory Stock Transfer Model.

    Facilitates and tracks physical inventory shipment between retail branches or warehouses.

    Attributes:
        transfer_number (str): Tracking manifest code (e.g. 'TRF-20261115-A1B2C3').
        source_store_id (UUID): Originating branch or distribution warehouse.
        destination_store_id (UUID): Receiving branch or destination store outlet.
        product_id (UUID): Foreign key to the catalog Product being transferred.
        quantity (Decimal): Quantity of units in transit.
        status (str): Current workflow status ('PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED').
        transferred_by (str, optional): Operator who authorized and initiated the shipment.
        received_by (str, optional): Staff member who accepted delivery at the destination.
        transfer_date (datetime, optional): Timestamp when goods departed the source branch.
        received_date (datetime, optional): Timestamp when goods were verified at the destination.
        notes (str, optional): Waybill numbers, courier notes, or carrier details.
        product (Product): Related catalog product entity.
    """
    __tablename__ = "stock_transfers"

    # Unique transfer tracking number
    transfer_number: Mapped[str] = mapped_column(
        String(64),
        unique=True,
        nullable=False,
        index=True,
        doc="Human-readable tracking manifest number (e.g. TRF-20261115-A1B2C3).",
    )
    # Source branch identifier
    source_store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
        doc="Originating store / warehouse identifier.",
    )
    # Destination branch identifier
    destination_store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
        doc="Target destination store identifier.",
    )
    # Transferred product
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Target product identifier being relocated.",
    )
    # Quantity transferred
    quantity: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        doc="Quantity units to transfer between outlets.",
    )
    # Lifecycle status
    status: Mapped[str] = mapped_column(
        String(32),
        default="PENDING",
        nullable=False,
        index=True,
        doc="Transfer status: 'PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED'.",
    )
    # Personnel audit
    transferred_by: Mapped[Optional[str]] = mapped_column(
        String(128), nullable=True,
        doc="Operator authorizing departure."
    )
    received_by: Mapped[Optional[str]] = mapped_column(
        String(128), nullable=True,
        doc="Operator confirming destination receipt."
    )
    # Logistics milestones
    transfer_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
        doc="Departure timestamp (UTC)."
    )
    received_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
        doc="Receipt timestamp (UTC)."
    )
    # Carrier notes
    notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True,
        doc="Waybill number or shipping instructions."
    )

    # Relationship
    product: Mapped["Product"] = relationship("Product", back_populates="stock_transfers")


__all__ = ["StockAdjustment", "StockTransfer"]

"""
Retaillet Vendor & Supplier Management Models.

Defines the Supplier entity representing manufacturers, wholesale distributors,
and procurement vendors who supply inventory to the retail enterprise.
"""

from typing import Optional
import uuid
from sqlalchemy import Boolean, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class Supplier(Base, UUIDMixin, TimestampMixin):
    """
    Supplier / Vendor Entity Model.

    Tracks vendor commercial accounts, representative contact points, addresses,
    tax registration numbers, and active supplier status.

    Attributes:
        store_id (UUID): Multi-tenant or store identifier managing this supplier contract.
        company_name (str): Corporate legal name of the vendor or distributor.
        contact_name (str, optional): Key account manager or point of contact.
        email (str, optional): Procurement and purchase order email address.
        phone (str, optional): Commercial telephone contact number.
        address (str, optional): Headquarters or warehouse delivery origin address.
        tax_id (str, optional): Vendor government tax number (e.g. GSTIN, VAT, Corporate EIN).
        is_active (bool): Operational status flag determining procurement eligibility.
    """
    __tablename__ = "suppliers"

    # Multi-tenant outlet identifier
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
        default=uuid.uuid4,
        doc="Tenant or outlet store identifier.",
    )
    # Corporate commercial entity name
    company_name: Mapped[str] = mapped_column(
        String(255), nullable=False, index=True,
        doc="Corporate or wholesale company name."
    )
    # Contact representative
    contact_name: Mapped[Optional[str]] = mapped_column(
        String(128), nullable=True,
        doc="Name of primary sales agent or account executive."
    )
    # Contact email
    email: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, index=True,
        doc="Corporate procurement email address."
    )
    # Telephone contact
    phone: Mapped[Optional[str]] = mapped_column(
        String(32), nullable=True, index=True,
        doc="Corporate telephone number."
    )
    # Physical street address
    address: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True,
        doc="Physical or billing warehouse address."
    )
    # Government tax registration ID
    tax_id: Mapped[Optional[str]] = mapped_column(
        String(64),
        nullable=True,
        doc="Tax identification number (e.g. GSTIN, VAT ID).",
    )
    # Operational status
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False,
        doc="Operational status controlling purchase order creation."
    )


__all__ = ["Supplier"]

"""
Retaillet Customer Relationship Management (CRM) Models.

Defines the Customer entity for tracking consumer and enterprise buyers,
managing credit limits, auditing outstanding accounts receivable, and tracking transaction history.
"""

from decimal import Decimal
from typing import List, Optional
import uuid
from sqlalchemy import Boolean, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Customer(Base, UUIDMixin, TimestampMixin):
    """
    Customer Entity Model.

    Tracks customer personal/commercial contact details, fiscal identifiers,
    credit thresholds, and historical invoices.

    Attributes:
        store_id (UUID): Multi-tenant or branch outlet identifier where customer is registered.
        name (str): Full legal name or commercial trade identity of the customer.
        email (str, optional): Primary contact email address (used for electronic invoicing).
        phone (str, optional): Primary contact telephone or mobile phone number.
        address (str, optional): Billing and shipping physical address.
        tax_id (str, optional): Government tax identification number (e.g. GSTIN, VAT ID).
        credit_limit (Decimal): Maximum authorized credit balance permitted for this customer.
        current_balance (Decimal): Outstanding unpaid balance due to the retail business.
        is_active (bool): Operational flag indicating whether account is in good standing.
        invoices (List[Invoice]): Relational collection of invoices issued to this customer.
    """
    __tablename__ = "customers"

    # Multi-tenant outlet identifier
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
        default=uuid.uuid4,
        doc="Tenant or outlet store identifier.",
    )
    # Full customer title/name (indexed for quick lookup at POS)
    name: Mapped[str] = mapped_column(
        String(128), nullable=False, index=True,
        doc="Customer full legal or business name."
    )
    # Contact email address (indexed for CRM search)
    email: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, index=True,
        doc="Customer email address."
    )
    # Telephone number (indexed for POS checkout phone search)
    phone: Mapped[Optional[str]] = mapped_column(
        String(32), nullable=True, index=True,
        doc="Primary phone number for lookup and SMS notifications."
    )
    # Physical street address
    address: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True,
        doc="Billing and physical shipping address."
    )
    # Fiscal identifier
    tax_id: Mapped[Optional[str]] = mapped_column(
        String(64),
        nullable=True,
        doc="Tax identification number (e.g. GSTIN, VAT ID).",
    )
    # Maximum allowable store credit
    credit_limit: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Approved store credit limit."
    )
    # Running unpaid credit balance
    current_balance: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Current outstanding debt balance owed by customer."
    )
    # Account status
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False,
        doc="Active status controlling customer eligibility for sales."
    )

    # Invoices billed to this customer
    invoices: Mapped[List["Invoice"]] = relationship(
        "Invoice", back_populates="customer"
    )


__all__ = ["Customer"]

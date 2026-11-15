"""
Retaillet Invoicing, Line Items & Payment Transaction Models.

Manages Point of Sale (POS) receipts, B2B/B2C sales invoices, returns,
line item calculations, and tender payment records.

Key Capabilities:
    - Multi-tender checkout support (Cash, Card, UPI, Store Credit, Split Payments).
    - Line-level granularity with unit cost, selling price, discounts, and item taxes.
    - Automatic calculation and persistence of financial figures (subtotal, taxes, dues).
    - Full transaction lifecycle tracking ('PAID', 'PARTIAL', 'DUE', 'REFUNDED').
"""

from decimal import Decimal
from typing import List, Optional
import uuid
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Invoice(Base, UUIDMixin, TimestampMixin):
    """
    Sales and Purchase Invoice Transaction Record.

    Maintains high-level transaction metadata, financial aggregates, payment statuses,
    and associated customer/store identifiers.

    Attributes:
        invoice_number (str): Human-readable unique serial code (e.g. 'INV-20261115-A1B2C3').
        store_id (UUID): Multi-tenant or retail outlet identifier issuing the invoice.
        customer_id (UUID, optional): Foreign key to Customer entity (null for walk-in guest).
        subtotal (Decimal): Cumulative sum of line items before tax and invoice discounts.
        tax_amount (Decimal): Total taxes calculated across all line items.
        discount_amount (Decimal): Overall invoice-level discount applied.
        total_amount (Decimal): Net payable amount (subtotal + tax_amount - discount_amount).
        amount_paid (Decimal): Total money collected during checkout and subsequent payments.
        amount_due (Decimal): Remaining unpaid balance (total_amount - amount_paid).
        payment_status (str): Settlement state ('PAID', 'PARTIAL', 'DUE', 'REFUNDED').
        payment_method (str): Primary tender method ('CASH', 'CARD', 'UPI', 'CREDIT', 'SPLIT').
        invoice_type (str): Operational transaction type ('SALE', 'SALE_RETURN', 'PURCHASE', 'PURCHASE_RETURN').
        notes (str, optional): Cashier remarks, delivery instructions, or return rationale.
        customer (Customer): Related customer record.
        items (List[InvoiceItem]): Line items belonging to this invoice.
        payments (List[Payment]): Payment installments or receipts tendered against this invoice.
    """
    __tablename__ = "invoices"

    # Human-readable unique transaction serial
    invoice_number: Mapped[str] = mapped_column(
        String(64), unique=True, nullable=False, index=True,
        doc="Unique human-readable invoice serial code."
    )
    # Store outlet identifier
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
        default=uuid.uuid4,
        doc="Tenant or store outlet identifier.",
    )
    # Optional customer foreign key
    customer_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("customers.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Customer reference; nullable for anonymous retail walk-ins.",
    )

    # Financial figures
    subtotal: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Gross sum of line items before tax and invoice-level discounts."
    )
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Total tax calculated across all items."
    )
    discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Invoice-wide discount reduction."
    )
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Net payable balance (subtotal + tax - discount)."
    )
    amount_paid: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Total tendered payments."
    )
    amount_due: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Remaining unpaid balance."
    )

    # Status & Categorization
    payment_status: Mapped[str] = mapped_column(
        String(32), default="PAID", nullable=False, index=True,
        doc="Settlement status: 'PAID', 'PARTIAL', 'DUE', 'REFUNDED'.",
    )
    payment_method: Mapped[str] = mapped_column(
        String(32), default="CASH", nullable=False,
        doc="Primary tender: 'CASH', 'CARD', 'UPI', 'CREDIT', 'SPLIT'.",
    )
    invoice_type: Mapped[str] = mapped_column(
        String(32), default="SALE", nullable=False, index=True,
        doc="Transaction type: 'SALE', 'SALE_RETURN', 'PURCHASE', 'PURCHASE_RETURN'.",
    )
    notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True,
        doc="Optional cashier notes or return authorization justification."
    )

    # Relationships
    customer: Mapped[Optional["Customer"]] = relationship("Customer", back_populates="invoices")
    items: Mapped[List["InvoiceItem"]] = relationship(
        "InvoiceItem", back_populates="invoice", cascade="all, delete-orphan"
    )
    payments: Mapped[List["Payment"]] = relationship(
        "Payment", back_populates="invoice", cascade="all, delete-orphan"
    )


class InvoiceItem(Base, UUIDMixin, TimestampMixin):
    """
    Individual Line Item Entity.

    Represents an atomic purchase unit within an invoice, detailing quantities,
    cost/selling price per unit, item discounts, and statutory taxes.

    Attributes:
        invoice_id (UUID): Foreign key to the parent Invoice.
        product_id (UUID): Foreign key to the purchased Product.
        quantity (Decimal): Number of units purchased (supports decimals for fractional units).
        unit_cost_price (Decimal): Product cost price at the exact moment of sale (used for historical COGS).
        unit_selling_price (Decimal): Shelf selling price per unit at the time of sale.
        tax_rate (Decimal): Tax percentage applied to this line item.
        tax_amount (Decimal): Absolute tax amount computed for this item.
        discount_amount (Decimal): Direct item-specific promotional discount.
        total_price (Decimal): Final net line price (quantity * unit_selling_price + tax - discount).
        invoice (Invoice): Parent invoice entity.
        product (Product): Associated catalog product entity.
    """
    __tablename__ = "invoice_items"

    # Parent invoice reference
    invoice_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("invoices.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Parent invoice identifier.",
    )
    # Sold catalog product reference
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
        doc="Target catalog product identifier.",
    )

    # Quantity & pricing
    quantity: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("1.00"), nullable=False,
        doc="Units sold."
    )
    unit_cost_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Unit wholesale cost price captured at checkout for accurate historical COGS."
    )
    unit_selling_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Unit shelf price charged to customer."
    )
    tax_rate: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), default=Decimal("0.00"), nullable=False,
        doc="Tax percentage applied."
    )
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Tax monetary amount."
    )
    discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Item-specific promotional discount."
    )
    total_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00"), nullable=False,
        doc="Net line item total."
    )

    # Relationships
    invoice: Mapped["Invoice"] = relationship("Invoice", back_populates="items")
    product: Mapped["Product"] = relationship("Product", back_populates="invoice_items")


class Payment(Base, UUIDMixin, TimestampMixin):
    """
    Tender Payment Transaction Entity.

    Records monetary receipts tendered against an invoice, supporting split payments,
    card authorizations, or external gateway settlement references.

    Attributes:
        invoice_id (UUID): Foreign key to the paid Invoice.
        amount (Decimal): Monetary value of this payment installment.
        payment_method (str): Method used ('CASH', 'CARD', 'UPI', 'CREDIT').
        transaction_reference (str, optional): External transaction ID or POS terminal authorization code.
        notes (str, optional): Additional payment comments.
        invoice (Invoice): Parent invoice entity.
    """
    __tablename__ = "payments"

    # Parent invoice reference
    invoice_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("invoices.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Parent invoice identifier.",
    )
    # Payment amount
    amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False,
        doc="Tendered payment installment amount."
    )
    # Tender method
    payment_method: Mapped[str] = mapped_column(
        String(32), default="CASH", nullable=False,
        doc="Payment medium ('CASH', 'CARD', 'UPI', 'CREDIT')."
    )
    # Bank / gateway reference
    transaction_reference: Mapped[Optional[str]] = mapped_column(
        String(128), nullable=True,
        doc="Payment terminal authorization code or gateway reference ID."
    )
    # Remarks
    notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True,
        doc="Optional cashier payment remarks."
    )

    # Relationships
    invoice: Mapped["Invoice"] = relationship("Invoice", back_populates="payments")


__all__ = ["Invoice", "InvoiceItem", "Payment"]

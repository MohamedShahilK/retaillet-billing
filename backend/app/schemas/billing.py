"""
Retaillet Billing, Invoicing & POS Pydantic Schemas.

Defines schemas for POS checkout, line-item pricing, tax breakdowns,
invoice historical querying, and tender payment processing.

Architecture & Validation:
    - Atomic POS Input: InvoiceCreate expects a non-empty list of items (min_length=1).
    - Fractional Quantities: Decimal quantities for items sold by weight/volume.
    - Full Receipt Serialization: InvoiceRead includes customer profiles, line items, and payment receipts.
"""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field

from app.schemas.customer import CustomerRead


# -----------------------------------------------------------------------------
# Payment Schemas
# -----------------------------------------------------------------------------
class PaymentBase(BaseModel):
    """
    Base attributes common to all Payment schemas.
    """
    amount: Decimal = Field(..., ge=0, description="Tender payment amount")
    payment_method: str = Field("CASH", description="Payment method: 'CASH', 'CARD', 'UPI', 'CREDIT'")
    transaction_reference: Optional[str] = Field(None, max_length=128, description="Card/UPI reference code")
    notes: Optional[str] = Field(None, description="Optional payment remarks")


class PaymentCreate(PaymentBase):
    """
    Schema for creating a standalone payment installment against an invoice.
    """
    pass


class PaymentRead(PaymentBase):
    """
    Schema for serializing a Payment record in API responses.
    """
    id: uuid.UUID = Field(..., description="Unique payment UUID")
    invoice_id: uuid.UUID = Field(..., description="Associated invoice UUID")
    created_at: datetime = Field(..., description="Payment timestamp (UTC)")
    updated_at: datetime = Field(..., description="Record update timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Invoice Item Schemas
# -----------------------------------------------------------------------------
class InvoiceItemBase(BaseModel):
    """
    Base attributes for a line item being submitted at POS checkout.
    """
    product_id: uuid.UUID = Field(..., description="UUID of the product being purchased")
    quantity: Decimal = Field(default=Decimal("1.00"), gt=0, description="Quantity of units (greater than 0)")
    unit_selling_price: Optional[Decimal] = Field(
        None, ge=0, description="Override unit price; if null, fetches from product catalog"
    )
    discount_amount: Decimal = Field(
        default=Decimal("0.00"), ge=0, description="Direct item-level promotional discount"
    )


class InvoiceItemCreate(InvoiceItemBase):
    """
    Schema for submitting a single line item during POS checkout.
    """
    pass


class InvoiceItemRead(BaseModel):
    """
    Schema for serializing an InvoiceItem entity with calculated line-level figures.
    """
    id: uuid.UUID = Field(..., description="Unique line item UUID")
    invoice_id: uuid.UUID = Field(..., description="Parent invoice UUID")
    product_id: uuid.UUID = Field(..., description="Target catalog product UUID")
    quantity: Decimal = Field(..., description="Quantity of units sold")
    unit_cost_price: Decimal = Field(..., description="Historical acquisition wholesale cost")
    unit_selling_price: Decimal = Field(..., description="Charged shelf selling price per unit")
    tax_rate: Decimal = Field(..., description="Tax percentage applied")
    tax_amount: Decimal = Field(..., description="Computed tax monetary amount")
    discount_amount: Decimal = Field(..., description="Applied discount reduction")
    total_price: Decimal = Field(..., description="Net line item total")
    created_at: datetime = Field(..., description="Creation timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Invoice Schemas
# -----------------------------------------------------------------------------
class InvoiceCreate(BaseModel):
    """
    Schema submitted to POST /api/v1/invoices/checkout to execute an atomic POS transaction.
    """
    store_id: Optional[uuid.UUID] = Field(None, description="Outlet store UUID")
    customer_id: Optional[uuid.UUID] = Field(None, description="Optional customer UUID (null for walk-in guest)")
    discount_amount: Decimal = Field(default=Decimal("0.00"), ge=0, description="Invoice-level discount amount")
    payment_method: str = Field(default="CASH", description="'CASH', 'CARD', 'UPI', 'CREDIT', 'SPLIT'")
    amount_paid: Optional[Decimal] = Field(None, ge=0, description="Amount tendered (defaults to total for instant paid checkout)")
    invoice_type: str = Field(default="SALE", description="'SALE', 'SALE_RETURN', 'PURCHASE', 'PURCHASE_RETURN'")
    notes: Optional[str] = Field(None, description="Optional invoice remarks or delivery instructions")
    items: List[InvoiceItemCreate] = Field(..., min_length=1, description="List of purchased cart items")


class InvoiceRead(BaseModel):
    """
    Complete schema for serializing an Invoice with nested customer, line items, and payment receipts.
    """
    id: uuid.UUID = Field(..., description="Unique invoice UUID")
    invoice_number: str = Field(..., description="Unique serial identifier (e.g., INV-20261115-A1B2C3)")
    store_id: uuid.UUID = Field(..., description="Originating store outlet UUID")
    customer_id: Optional[uuid.UUID] = Field(None, description="Associated customer UUID")
    subtotal: Decimal = Field(..., description="Gross items subtotal before tax and invoice discounts")
    tax_amount: Decimal = Field(..., description="Cumulative tax amount across all items")
    discount_amount: Decimal = Field(..., description="Invoice-level discount applied")
    total_amount: Decimal = Field(..., description="Net payable invoice amount")
    amount_paid: Decimal = Field(..., description="Cumulative amount tendered")
    amount_due: Decimal = Field(..., description="Outstanding unpaid debt balance")
    payment_status: str = Field(..., description="Settlement state: 'PAID', 'PARTIAL', 'DUE', 'REFUNDED'")
    payment_method: str = Field(..., description="Tender method: 'CASH', 'CARD', 'UPI', 'CREDIT', 'SPLIT'")
    invoice_type: str = Field(..., description="Transaction category: 'SALE', 'SALE_RETURN', 'PURCHASE'")
    notes: Optional[str] = Field(None, description="Invoice remarks")
    created_at: datetime = Field(..., description="Invoice creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Invoice update timestamp (UTC)")

    customer: Optional[CustomerRead] = Field(None, description="Associated customer profile")
    items: List[InvoiceItemRead] = Field(default=[], description="List of invoice line items")
    payments: List[PaymentRead] = Field(default=[], description="List of payments tendered")

    model_config = ConfigDict(from_attributes=True)


__all__ = [
    "PaymentBase", "PaymentCreate", "PaymentRead",
    "InvoiceItemBase", "InvoiceItemCreate", "InvoiceItemRead",
    "InvoiceCreate", "InvoiceRead",
]

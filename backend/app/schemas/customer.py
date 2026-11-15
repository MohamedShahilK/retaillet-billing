"""
Retaillet Customer Relationship Management (CRM) Pydantic Schemas.

Defines validation and serialization models for customer profiles, contact directories,
credit limit administration, and ledger balances.

Architecture & Validation:
    - Email Validation: Automated syntax checking via Pydantic EmailStr.
    - Financial Precision: Decimal representation for credit limits and debt balances.
    - ORM Mode: ConfigDict(from_attributes=True) for seamless conversion from Customer entities.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field

# Graceful EmailStr import with str fallback if email-validator package is pending
try:
    from pydantic import EmailStr
    import email_validator  # Ensure dependency is installed before schema generation
    EmailField = EmailStr
except ImportError:
    EmailField = str


class CustomerBase(BaseModel):
    """
    Base attributes common to all Customer schemas.
    """
    store_id: Optional[uuid.UUID] = Field(None, description="Store outlet UUID where registered")
    name: str = Field(..., max_length=128, description="Customer full name or business entity")
    email: Optional[EmailField] = Field(None, description="Valid email address for invoices")
    phone: Optional[str] = Field(None, max_length=32, description="Contact telephone number")
    address: Optional[str] = Field(None, description="Billing and shipping physical address")
    tax_id: Optional[str] = Field(None, max_length=64, description="Customer tax identifier (e.g., GSTIN)")
    credit_limit: Decimal = Field(default=Decimal("0.00"), ge=0, description="Approved store credit limit")
    current_balance: Decimal = Field(default=Decimal("0.00"), description="Outstanding account balance owed")
    is_active: bool = Field(True, description="Account active status")


class CustomerCreate(CustomerBase):
    """
    Schema for creating a new Customer profile.
    """
    pass


class CustomerUpdate(BaseModel):
    """
    Schema for updating an existing Customer profile (all fields optional).
    """
    name: Optional[str] = Field(None, max_length=128, description="Updated name")
    email: Optional[EmailField] = Field(None, description="Updated email address")
    phone: Optional[str] = Field(None, max_length=32, description="Updated telephone number")
    address: Optional[str] = Field(None, description="Updated address")
    tax_id: Optional[str] = Field(None, max_length=64, description="Updated tax ID")
    credit_limit: Optional[Decimal] = Field(None, ge=0, description="Updated credit limit")
    current_balance: Optional[Decimal] = Field(None, description="Updated ledger balance")
    is_active: Optional[bool] = Field(None, description="Updated active status")


class CustomerRead(CustomerBase):
    """
    Schema for serializing a Customer profile in API responses.
    """
    id: uuid.UUID = Field(..., description="Unique customer UUID")
    created_at: datetime = Field(..., description="Record creation timestamp (UTC)")
    updated_at: datetime = Field(..., description="Record last update timestamp (UTC)")

    model_config = ConfigDict(from_attributes=True)


__all__ = ["CustomerBase", "CustomerCreate", "CustomerUpdate", "CustomerRead"]

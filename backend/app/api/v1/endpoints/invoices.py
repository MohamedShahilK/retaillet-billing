"""
Retaillet Invoicing, Sales & POS Checkout API Endpoints.

Handles POS checkout transactions, invoice historical lookup, and receipt generation.

Endpoints:
    - POST /api/v1/invoices/checkout: Atomically verifies stock, reserves inventory,
      calculates taxes/discounts, creates invoice and payment receipts.
    - GET /api/v1/invoices: Paginated historical invoice ledger with status and customer filtering.
    - GET /api/v1/invoices/{invoice_id}: Detailed invoice lookup with line items and payments.
"""

from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.billing import InvoiceCreate, InvoiceRead
from app.services.billing_service import billing_service

# Initialize modular APIRouter with tag categorization
router = APIRouter(prefix="/invoices", tags=["Invoices & POS Checkout"])


@router.post(
    "/checkout",
    response_model=InvoiceRead,
    status_code=status.HTTP_201_CREATED,
    summary="Process POS Checkout & Issue Invoice",
    description="Validates items, deducts stock balances, calculates taxes/discounts, creates invoice and payment records.",
)
async def checkout(
    invoice_in: InvoiceCreate,
    db: AsyncSession = Depends(get_db),
) -> InvoiceRead:
    """
    HTTP POST handler processing an atomic Point of Sale (POS) checkout transaction.

    Workflow:
        1. Acquires row-level pessimistic locks on requested catalog items.
        2. Validates on-hand stock sufficiency.
        3. Computes statutory line-level taxes, promotional discounts, and net totals.
        4. Decrements physical on-hand stock units in the catalog.
        5. Logs payment installment if tendered.
        6. Updates customer credit ledger if unpaid balance remains.
        7. Commits transaction and returns persisted invoice.

    Args:
        invoice_in (InvoiceCreate): Checkout payload containing items, tenders, and customer reference.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        InvoiceRead: Newly generated invoice with line items and payment receipts.

    Raises:
        HTTPException (404): If a requested product ID is not found.
        HTTPException (400): If insufficient stock exists for sale items.
    """
    return await billing_service.create_checkout_invoice(db, invoice_in)


@router.get(
    "",
    response_model=List[InvoiceRead],
    status_code=status.HTTP_200_OK,
    summary="List Historical Invoices",
    description="Returns a paginated list of invoices with filters for payment status, type, customer, or store.",
)
async def list_invoices(
    skip: int = Query(0, ge=0, description="Offset pagination index"),
    limit: int = Query(50, ge=1, le=200, description="Page batch size (1 to 200)"),
    store_id: Optional[uuid.UUID] = Query(None, description="Filter by store outlet UUID"),
    payment_status: Optional[str] = Query(None, description="Filter by status ('PAID', 'PARTIAL', 'DUE')"),
    invoice_type: Optional[str] = Query(None, description="Filter by type ('SALE', 'SALE_RETURN', 'PURCHASE')"),
    customer_id: Optional[uuid.UUID] = Query(None, description="Filter by customer UUID"),
    db: AsyncSession = Depends(get_db),
) -> List[InvoiceRead]:
    """
    HTTP GET handler querying historical invoices.

    Args:
        skip (int): Offset pagination index.
        limit (int): Batch size.
        store_id (Optional[uuid.UUID]): Store outlet UUID filter.
        payment_status (Optional[str]): Status filter ('PAID', 'PARTIAL', 'DUE').
        invoice_type (Optional[str]): Category filter ('SALE', 'SALE_RETURN', 'PURCHASE').
        customer_id (Optional[uuid.UUID]): Filter invoices for a specific customer.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        List[InvoiceRead]: Filtered list of historical invoices ordered newest first.
    """
    return await billing_service.get_invoices(
        db,
        skip=skip,
        limit=limit,
        store_id=store_id,
        payment_status=payment_status,
        invoice_type=invoice_type,
        customer_id=customer_id,
    )


@router.get(
    "/{invoice_id}",
    response_model=InvoiceRead,
    status_code=status.HTTP_200_OK,
    summary="Get Invoice by UUID",
    description="Retrieves a single invoice along with line items, tax breakdowns, and payment history.",
)
async def get_invoice(
    invoice_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> InvoiceRead:
    """
    HTTP GET handler retrieving a single invoice entity by UUID.

    Args:
        invoice_id (uuid.UUID): Target invoice UUID.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        InvoiceRead: Invoice entity with line items and payments.

    Raises:
        HTTPException (404): If invoice with specified UUID does not exist.
    """
    invoice = await billing_service.get_invoice_by_id(db, invoice_id)
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Invoice with ID '{invoice_id}' was not found.",
        )
    return invoice


__all__ = ["router"]

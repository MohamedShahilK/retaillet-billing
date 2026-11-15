"""
Retaillet Stock Operations & Warehouse Logistics API Endpoints.

Handles inventory stock level adjustments and inter-branch inventory transfers.

Endpoints:
    - POST /api/v1/stock/adjustments: Records shrinkage, damage, expiration, or manual count adjustments.
    - POST /api/v1/stock/transfers: Reserves stock and initializes an inter-branch transfer tracking manifest.
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.stock import (
    StockAdjustmentCreate,
    StockAdjustmentRead,
    StockTransferCreate,
    StockTransferRead,
)
from app.services.inventory_service import inventory_service

# Initialize modular APIRouter with tag categorization
router = APIRouter(prefix="/stock", tags=["Stock Operations"])


@router.post(
    "/adjustments",
    response_model=StockAdjustmentRead,
    status_code=status.HTTP_201_CREATED,
    summary="Record Stock Adjustment",
    description="Adjusts on-hand product inventory for damage, expiry, loss, or audit discrepancies.",
)
async def record_stock_adjustment(
    adjustment_in: StockAdjustmentCreate,
    db: AsyncSession = Depends(get_db),
) -> StockAdjustmentRead:
    """
    HTTP POST handler logging a physical inventory count reconciliation or shrinkage write-off.

    Args:
        adjustment_in (StockAdjustmentCreate): Target product UUID, delta quantity, and reason code.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        StockAdjustmentRead: Persisted stock adjustment audit record.

    Raises:
        HTTPException (404): If the target product is not found in the catalog.
    """
    return await inventory_service.create_stock_adjustment(db, adjustment_in)


@router.post(
    "/transfers",
    response_model=StockTransferRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Inter-Branch Stock Transfer",
    description="Reserves stock from source outlet and initializes transfer tracking manifest.",
)
async def create_stock_transfer(
    transfer_in: StockTransferCreate,
    db: AsyncSession = Depends(get_db),
) -> StockTransferRead:
    """
    HTTP POST handler initiating an inter-branch stock transfer manifest.

    Args:
        transfer_in (StockTransferCreate): Source and destination store UUIDs, product UUID, and quantity.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        StockTransferRead: Created transfer manifest with status 'IN_TRANSIT'.

    Raises:
        HTTPException (404): If the target product is not found.
        HTTPException (400): If the source store has insufficient physical stock to transfer.
    """
    return await inventory_service.create_stock_transfer(db, transfer_in)


__all__ = ["router"]

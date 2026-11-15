"""
Retaillet Dashboard & Executive Analytics API Endpoints.

Provides endpoints for KPI aggregation, sales vs purchase graphs, overall catalog statistics,
and customer retention analytics.

Endpoints:
    - GET /api/v1/dashboard/metrics: The 4 primary dashboard metric cards (Sales, Purchases, Returns, Profit, Dues).
    - GET /api/v1/dashboard/sales-purchase: Comparative time-series revenue and procurement chart data.
    - GET /api/v1/dashboard/overall-info: Overall catalog counts, customer counts, supplier totals, and low stock warnings.
    - GET /api/v1/dashboard/customer-overview: Customer retention rates and demographic cohort segmentation.
"""

from typing import Optional
import uuid
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.dashboard import (
    CustomerOverviewResponse,
    DashboardKPIResponse,
    OverallInfoResponse,
    SalesPurchaseAnalyticsResponse,
)
from app.services.dashboard_service import dashboard_service

# Initialize modular APIRouter with tag categorization
router = APIRouter(prefix="/dashboard", tags=["Dashboard & Analytics"])


@router.get(
    "/metrics",
    response_model=DashboardKPIResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Consolidated Dashboard KPIs",
    description="Returns aggregate sales, purchases, sales returns, purchase returns, net sales, profit, and invoice due.",
)
async def get_dashboard_metrics(
    store_id: Optional[uuid.UUID] = Query(
        None, description="Optional store outlet UUID to filter KPIs by branch"
    ),
    db: AsyncSession = Depends(get_db),
) -> DashboardKPIResponse:
    """
    HTTP GET handler returning consolidated financial metrics for executive dashboard cards.

    Args:
        store_id (Optional[uuid.UUID]): Store outlet UUID to filter by, or None for company-wide.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        DashboardKPIResponse: Consolidated financial metrics.
    """
    return await dashboard_service.get_kpis(db, store_id=store_id)


@router.get(
    "/sales-purchase",
    response_model=SalesPurchaseAnalyticsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Sales vs Purchase Analytics Time-Series",
    description="Returns monthly comparative revenue versus inventory expenditure data.",
)
async def get_sales_purchase_chart(
    period: str = Query(
        "year", description="Analysis interval ('week', 'month', 'year'). Defaults to 'year'"
    ),
    store_id: Optional[uuid.UUID] = Query(
        None, description="Optional store outlet UUID to filter time-series by branch"
    ),
    db: AsyncSession = Depends(get_db),
) -> SalesPurchaseAnalyticsResponse:
    """
    HTTP GET handler returning time-series timeline points for the Sales & Purchase comparison chart.

    Args:
        period (str): Interval grouping ('week', 'month', 'year').
        store_id (Optional[uuid.UUID]): Store outlet UUID filter.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        SalesPurchaseAnalyticsResponse: Chronological array of sales and purchase data points.
    """
    return await dashboard_service.get_sales_purchase_analytics(db, period=period, store_id=store_id)


@router.get(
    "/overall-info",
    response_model=OverallInfoResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Overall Catalog & System Stats",
    description="Returns total products, active customers, vendors, invoices, and low stock count.",
)
async def get_overall_system_info(
    store_id: Optional[uuid.UUID] = Query(
        None, description="Optional store outlet UUID to filter statistics by branch"
    ),
    db: AsyncSession = Depends(get_db),
) -> OverallInfoResponse:
    """
    HTTP GET handler returning catalog volume, CRM directory size, and inventory alert statistics.

    Args:
        store_id (Optional[uuid.UUID]): Store outlet UUID filter.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        OverallInfoResponse: System-wide counts and low-stock warning indicators.
    """
    return await dashboard_service.get_overall_info(db, store_id=store_id)


@router.get(
    "/customer-overview",
    response_model=CustomerOverviewResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Customer Growth & Retention Overview",
    description="Returns retention rates, active customer metrics, and cohort segmentation.",
)
async def get_customer_overview(
    store_id: Optional[uuid.UUID] = Query(
        None, description="Optional store outlet UUID to filter customer metrics by branch"
    ),
    db: AsyncSession = Depends(get_db),
) -> CustomerOverviewResponse:
    """
    HTTP GET handler returning customer acquisition rates, repeat buyer percentages, and cohort distribution.

    Args:
        store_id (Optional[uuid.UUID]): Store outlet UUID filter.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        CustomerOverviewResponse: Customer growth and retention metrics.
    """
    return await dashboard_service.get_customer_overview(db, store_id=store_id)


__all__ = ["router"]

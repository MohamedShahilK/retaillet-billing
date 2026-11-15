"""
Retaillet Executive Dashboard & Analytics Pydantic Schemas.

Defines response models for real-time KPI aggregates, sales/purchase comparison graphs,
inventory health indicators, and customer retention metrics matching frontend requirements.

Key Schema Models:
    - DashboardKPIResponse: The 4 high-level KPI cards (Sales, Purchases, Returns, Profit, Dues).
    - SalesPurchaseAnalyticsResponse: Monthly/weekly time-series revenue and procurement trends.
    - OverallInfoResponse: System-wide counts of catalog items, CRM customers, suppliers, and low stocks.
    - CustomerOverviewResponse: Customer retention ratios and cohort segmentation.
"""

from decimal import Decimal
from typing import List
from pydantic import BaseModel, Field


class DashboardKPIResponse(BaseModel):
    """
    Consolidated Executive KPI Figures.

    Directly feeds the primary metric cards on the Retaillet executive dashboard view.
    """
    total_sales: Decimal = Field(default=Decimal("0.00"), description="Gross Sales revenue before returns")
    total_purchase: Decimal = Field(default=Decimal("0.00"), description="Gross Purchase procurement expenditure")
    sales_return: Decimal = Field(default=Decimal("0.00"), description="Cumulative value of merchandise returned by customers")
    purchase_return: Decimal = Field(default=Decimal("0.00"), description="Cumulative value of inventory returned to suppliers")
    net_sales: Decimal = Field(default=Decimal("0.00"), description="Net Sales = Total Sales - Sales Return")
    net_purchase: Decimal = Field(default=Decimal("0.00"), description="Net Purchase = Total Purchase - Purchase Return")
    gross_profit: Decimal = Field(default=Decimal("0.00"), description="Gross Profit = Net Sales - Cost of Goods Sold (COGS)")
    invoice_due: Decimal = Field(default=Decimal("0.00"), description="Total outstanding accounts receivable across unpaid invoices")


class SalesPurchasePoint(BaseModel):
    """
    Single Periodic Point in the Sales vs Purchase Analytics Timeline.
    """
    label: str = Field(..., description="Timeline point (e.g., 'Jan', 'Feb', 'Mon', '2026-W45')")
    sales: Decimal = Field(default=Decimal("0.00"), description="Sales revenue generated in this interval")
    purchase: Decimal = Field(default=Decimal("0.00"), description="Purchase spend incurred in this interval")


class SalesPurchaseAnalyticsResponse(BaseModel):
    """
    Time-Series Comparison Payload for the Sales & Purchase Chart.
    """
    period: str = Field("year", description="Selected analysis timeframe: 'week', 'month', 'year'")
    data: List[SalesPurchasePoint] = Field(default=[], description="Ordered sequence of timeline data points")


class OverallInfoResponse(BaseModel):
    """
    High-Level Operational Catalog, CRM, and Inventory Statistics.
    """
    total_products: int = Field(0, description="Total active catalog product SKUs")
    total_customers: int = Field(0, description="Total registered customer profiles")
    total_suppliers: int = Field(0, description="Total active procurement vendor partners")
    total_invoices: int = Field(0, description="Total historical invoices generated")
    low_stock_count: int = Field(0, description="Number of products at or beneath low stock thresholds")


class CustomerSegment(BaseModel):
    """
    Customer Cohort Segmentation Data Point.
    """
    label: str = Field(..., description="Segment identity (e.g., 'Loyal / Repeat', 'First Time', 'Dormant')")
    count: int = Field(..., description="Absolute count of customers within this cohort")
    percentage: float = Field(..., description="Proportionate percentage of total customer base")


class CustomerOverviewResponse(BaseModel):
    """
    Customer Growth, Frequency, and Retention Analytics.
    """
    total_customers: int = Field(0, description="Total customer database size")
    active_customers: int = Field(0, description="Customers with completed purchases in the last 30 days")
    new_customers_this_month: int = Field(0, description="New customer profiles onboarded during current calendar month")
    repeat_customer_rate: float = Field(0.0, description="Repeat customer percentage (customers with >1 order)")
    segments: List[CustomerSegment] = Field(default=[], description="Segment cohort distribution")


__all__ = [
    "DashboardKPIResponse",
    "SalesPurchasePoint",
    "SalesPurchaseAnalyticsResponse",
    "OverallInfoResponse",
    "CustomerSegment",
    "CustomerOverviewResponse",
]

"""
Retaillet Dashboard & Analytics Calculation Service.

Computes executive financial KPIs, net sales, gross margin profit, inventory health,
and customer retention analytics using asynchronous SQLAlchemy 2.0 queries.

Mathematical Formulations (Documented in DOCUMENTATION.md Chapter 6):
    - Net Sales = Gross Sales - Sales Returns
    - Net Purchases = Gross Purchases - Purchase Returns
    - Cost of Goods Sold (COGS) = Sum(Quantity * Unit Cost Price) for completed sales
    - Gross Profit = Net Sales - COGS
    - Invoice Receivables = Sum(Invoice.amount_due) for unpaid or partially settled invoices
"""

from decimal import Decimal
from typing import Optional
import uuid
from sqlalchemy import case, distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.billing import Invoice, InvoiceItem
from app.models.customer import Customer
from app.models.product import Product
from app.models.supplier import Supplier
from app.schemas.dashboard import (
    CustomerOverviewResponse,
    CustomerSegment,
    DashboardKPIResponse,
    OverallInfoResponse,
    SalesPurchaseAnalyticsResponse,
    SalesPurchasePoint,
)


class DashboardService:
    """
    Business Service Aggregating Executive Dashboard KPIs and Analytics.

    Encapsulates all analytical aggregation queries across invoices, products,
    customers, and vendors without polluting API endpoint routers.
    """

    @staticmethod
    async def get_kpis(
        db: AsyncSession, store_id: Optional[uuid.UUID] = None
    ) -> DashboardKPIResponse:
        """
        Calculates consolidated KPI figures: Total Sales, Total Purchases, Returns,
        Net Sales, Net Purchases, COGS, Gross Profit, and Outstanding Invoice Receivables.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            store_id (Optional[uuid.UUID]): Store outlet UUID to filter by, or None for company-wide.

        Returns:
            DashboardKPIResponse: Consolidated financial metrics matching the executive dashboard cards.
        """
        # Step 1: Formulate base filters (support multi-tenant or outlet-specific filtering)
        invoice_filters = []
        if store_id:
            invoice_filters.append(Invoice.store_id == store_id)

        # Step 2: Query invoice totals grouped by invoice_type in a single consolidated SQL pass
        sales_query = select(
            # Total Gross Sales
            func.coalesce(
                func.sum(
                    case((Invoice.invoice_type == "SALE", Invoice.total_amount), else_=0)
                ),
                0,
            ).label("total_sales"),
            # Total Customer Returns
            func.coalesce(
                func.sum(
                    case((Invoice.invoice_type == "SALE_RETURN", Invoice.total_amount), else_=0)
                ),
                0,
            ).label("sales_return"),
            # Total Wholesale Purchases
            func.coalesce(
                func.sum(
                    case((Invoice.invoice_type == "PURCHASE", Invoice.total_amount), else_=0)
                ),
                0,
            ).label("total_purchase"),
            # Total Supplier Returns
            func.coalesce(
                func.sum(
                    case((Invoice.invoice_type == "PURCHASE_RETURN", Invoice.total_amount), else_=0)
                ),
                0,
            ).label("purchase_return"),
            # Total Outstanding Accounts Receivable
            func.coalesce(
                func.sum(
                    case(
                        (Invoice.invoice_type == "SALE", Invoice.amount_due),
                        else_=0,
                    )
                ),
                0,
            ).label("invoice_due"),
        )

        if invoice_filters:
            sales_query = sales_query.where(*invoice_filters)

        result = await db.execute(sales_query)
        row = result.fetchone()

        # Extract values with safe Decimal conversion
        total_sales = Decimal(str(row.total_sales or "0.00"))
        sales_return = Decimal(str(row.sales_return or "0.00"))
        total_purchase = Decimal(str(row.total_purchase or "0.00"))
        purchase_return = Decimal(str(row.purchase_return or "0.00"))
        invoice_due = Decimal(str(row.invoice_due or "0.00"))

        # Step 3: Compute Net Revenue Figures
        net_sales = total_sales - sales_return
        net_purchase = total_purchase - purchase_return

        # Step 4: Compute Cost of Goods Sold (COGS) across all sold invoice items
        cogs_query = (
            select(
                func.coalesce(
                    func.sum(InvoiceItem.quantity * InvoiceItem.unit_cost_price), 0
                )
            )
            .join(Invoice, InvoiceItem.invoice_id == Invoice.id)
            .where(Invoice.invoice_type == "SALE")
        )
        if store_id:
            cogs_query = cogs_query.where(Invoice.store_id == store_id)

        cogs_result = await db.execute(cogs_query)
        cogs = Decimal(str(cogs_result.scalar_one_or_none() or "0.00"))

        # Step 5: Compute Gross Margin Profit (Net Sales - COGS)
        gross_profit = net_sales - cogs

        return DashboardKPIResponse(
            total_sales=total_sales,
            total_purchase=total_purchase,
            sales_return=sales_return,
            purchase_return=purchase_return,
            net_sales=net_sales,
            net_purchase=net_purchase,
            gross_profit=gross_profit,
            invoice_due=invoice_due,
        )

    @staticmethod
    async def get_sales_purchase_analytics(
        db: AsyncSession, period: str = "year", store_id: Optional[uuid.UUID] = None
    ) -> SalesPurchaseAnalyticsResponse:
        """
        Returns time-series data comparing sales revenue versus purchase expenses across months.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            period (str): Period scope ('week', 'month', 'year'). Defaults to 'year'.
            store_id (Optional[uuid.UUID]): Store outlet UUID to filter by.

        Returns:
            SalesPurchaseAnalyticsResponse: Sequence of chronological data points with sales and purchase sums.
        """
        months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

        # Aggregate monthly revenue and procurement expenses using SQL EXTRACT(MONTH)
        sales_by_month_query = (
            select(
                func.extract("month", Invoice.created_at).label("m"),
                func.coalesce(
                    func.sum(
                        case((Invoice.invoice_type == "SALE", Invoice.total_amount), else_=0)
                    ),
                    0,
                ).label("sales"),
                func.coalesce(
                    func.sum(
                        case((Invoice.invoice_type == "PURCHASE", Invoice.total_amount), else_=0)
                    ),
                    0,
                ).label("purchase"),
            )
            .group_by("m")
        )

        if store_id:
            sales_by_month_query = sales_by_month_query.where(Invoice.store_id == store_id)

        result = await db.execute(sales_by_month_query)
        rows = {
            int(r.m): (Decimal(str(r.sales or "0.00")), Decimal(str(r.purchase or "0.00")))
            for r in result.all()
        }

        # Build complete 12-month series, ensuring missing months are populated with zero
        points = []
        for i, name in enumerate(months, start=1):
            s, p = rows.get(i, (Decimal("0.00"), Decimal("0.00")))
            points.append(SalesPurchasePoint(label=name, sales=s, purchase=p))

        return SalesPurchaseAnalyticsResponse(period=period, data=points)

    @staticmethod
    async def get_overall_info(
        db: AsyncSession, store_id: Optional[uuid.UUID] = None
    ) -> OverallInfoResponse:
        """
        Gathers count totals for catalog items, registered customers, active suppliers,
        invoices, and products needing inventory replenishment.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            store_id (Optional[uuid.UUID]): Store outlet UUID to filter by.

        Returns:
            OverallInfoResponse: Operational headcount, catalog count, and stock warning totals.
        """
        # Product query filters
        prod_filters = [Product.is_active.is_(True)]
        if store_id:
            prod_filters.append(Product.store_id == store_id)

        total_prod_query = select(func.count(Product.id)).where(*prod_filters)
        low_stock_query = select(func.count(Product.id)).where(
            *prod_filters, Product.current_stock <= Product.low_stock_threshold
        )

        # Customers query
        cust_filters = [Customer.is_active.is_(True)]
        if store_id:
            cust_filters.append(Customer.store_id == store_id)
        cust_query = select(func.count(Customer.id)).where(*cust_filters)

        # Suppliers query
        supp_filters = [Supplier.is_active.is_(True)]
        if store_id:
            supp_filters.append(Supplier.store_id == store_id)
        supp_query = select(func.count(Supplier.id)).where(*supp_filters)

        # Invoices query
        inv_filters = []
        if store_id:
            inv_filters.append(Invoice.store_id == store_id)
        inv_query = select(func.count(Invoice.id))
        if inv_filters:
            inv_query = inv_query.where(*inv_filters)

        # Execute concurrent count queries
        total_prods = (await db.execute(total_prod_query)).scalar() or 0
        low_stock = (await db.execute(low_stock_query)).scalar() or 0
        total_custs = (await db.execute(cust_query)).scalar() or 0
        total_supps = (await db.execute(supp_query)).scalar() or 0
        total_invs = (await db.execute(inv_query)).scalar() or 0

        return OverallInfoResponse(
            total_products=total_prods,
            total_customers=total_custs,
            total_suppliers=total_supps,
            total_invoices=total_invs,
            low_stock_count=low_stock,
        )

    @staticmethod
    async def get_customer_overview(
        db: AsyncSession, store_id: Optional[uuid.UUID] = None
    ) -> CustomerOverviewResponse:
        """
        Computes customer acquisition statistics, repeat buyer ratios, and cohort distributions.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            store_id (Optional[uuid.UUID]): Store outlet UUID to filter by.

        Returns:
            CustomerOverviewResponse: Frequency distribution and retention percentages.
        """
        cust_filters = [Customer.is_active.is_(True)]
        if store_id:
            cust_filters.append(Customer.store_id == store_id)

        # 1. Total customer count
        total_cust_query = select(func.count(Customer.id)).where(*cust_filters)
        total_custs = (await db.execute(total_cust_query)).scalar() or 0

        # 2. Distinct customers with at least one historical invoice
        active_cust_query = (
            select(func.count(distinct(Invoice.customer_id)))
            .where(Invoice.customer_id.is_not(None))
        )
        if store_id:
            active_cust_query = active_cust_query.where(Invoice.store_id == store_id)

        active_custs = (await db.execute(active_cust_query)).scalar() or 0

        # 3. Repeat buyers: customers who have placed > 1 invoice
        repeat_subq = (
            select(Invoice.customer_id)
            .where(Invoice.customer_id.is_not(None))
            .group_by(Invoice.customer_id)
            .having(func.count(Invoice.id) > 1)
        )
        if store_id:
            repeat_subq = repeat_subq.where(Invoice.store_id == store_id)

        repeat_query = select(func.count()).select_from(repeat_subq.subquery())
        repeat_custs = (await db.execute(repeat_query)).scalar() or 0

        # 4. Repeat customer rate percentage calculation
        repeat_rate = round((repeat_custs / total_custs * 100), 2) if total_custs > 0 else 0.0

        # 5. Cohort breakdown
        segments = [
            CustomerSegment(
                label="Loyal / Repeat",
                count=repeat_custs,
                percentage=round((repeat_custs / total_custs * 100), 1) if total_custs > 0 else 0.0,
            ),
            CustomerSegment(
                label="First Time",
                count=max(0, active_custs - repeat_custs),
                percentage=round((max(0, active_custs - repeat_custs) / total_custs * 100), 1) if total_custs > 0 else 0.0,
            ),
            CustomerSegment(
                label="Dormant / New",
                count=max(0, total_custs - active_custs),
                percentage=round((max(0, total_custs - active_custs) / total_custs * 100), 1) if total_custs > 0 else 0.0,
            ),
        ]

        return CustomerOverviewResponse(
            total_customers=total_custs,
            active_customers=active_custs,
            new_customers_this_month=max(0, total_custs - repeat_custs),
            repeat_customer_rate=repeat_rate,
            segments=segments,
        )


# Singleton service instance
dashboard_service = DashboardService()

__all__ = ["DashboardService", "dashboard_service"]

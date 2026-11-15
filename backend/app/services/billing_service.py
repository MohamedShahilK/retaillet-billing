"""
Retaillet Billing & Checkout Transaction Service.

Orchestrates atomic POS checkouts, financial calculations (taxes, discounts, totals),
inventory deductions, customer balance tracking, and invoice queries.

Concurrency & Integrity Protections:
    - Pessimistic Row-Level Locking: `select(Product).where(...).with_for_update()` ensures that
      product stock is locked against concurrent cashiers selling the same item simultaneously.
    - Atomicity: Product stock mutation, line items, payments, and customer balance updates
      are committed in a single transactional block.
    - Immediate Stock Validation: Raises HTTP 400 immediately if requested units exceed on-hand stock.
"""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid
from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.billing import Invoice, InvoiceItem, Payment
from app.models.customer import Customer
from app.models.product import Product
from app.schemas.billing import InvoiceCreate


class BillingService:
    """
    Business Service Executing Invoicing and POS Checkout Workflows.

    Encapsulates all calculations for line-item pricing, statutory catalog taxes,
    promotional discounts, inventory balance reconciliation, and receipt generation.
    """

    @staticmethod
    def _generate_invoice_number(prefix: str = "INV") -> str:
        """
        Generates a human-friendly unique invoice number with date prefix and random suffix.

        Format:
            {prefix}-{YYYYMMDD}-{hex} (e.g. INV-20261115-A1B2C3)

        Args:
            prefix (str): Serial prefix code ('INV' for sales, 'RET' for returns). Defaults to 'INV'.

        Returns:
            str: Unique invoice serial number.
        """
        now_str = datetime.utcnow().strftime("%Y%m%d")
        random_suffix = uuid.uuid4().hex[:6].upper()
        return f"{prefix}-{now_str}-{random_suffix}"

    @classmethod
    async def create_checkout_invoice(
        cls, db: AsyncSession, invoice_in: InvoiceCreate
    ) -> Invoice:
        """
        Processes a full POS checkout transaction atomically:
            1. Locks catalog product records with `with_for_update()` to prevent race conditions.
            2. Validates on-hand stock availability for all cart items.
            3. Computes line-level pricing, catalog taxes, and discounts.
            4. Aggregates gross subtotal, cumulative taxes, invoice-level discounts, and net total.
            5. Decrements on-hand inventory for sold items (or increments for returns).
            6. Updates customer outstanding balance if credit was extended.
            7. Creates payment receipt if funds were tendered.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            invoice_in (InvoiceCreate): POS checkout payload containing cart items and tenders.

        Returns:
            Invoice: Newly created and committed Invoice entity with eager loaded relationships.

        Raises:
            HTTPException (404): If a requested product ID is not found in the catalog.
            HTTPException (400): If insufficient physical stock is available for sale.
        """
        store_id = invoice_in.store_id or uuid.uuid4()
        invoice_number = cls._generate_invoice_number(
            "RET" if invoice_in.invoice_type == "SALE_RETURN" else "INV"
        )

        subtotal = Decimal("0.00")
        total_tax = Decimal("0.00")
        item_entities: List[InvoiceItem] = []

        # ---------------------------------------------------------------------
        # Step 1: Process Cart Items with Row-Level Locking
        # ---------------------------------------------------------------------
        for item_in in invoice_in.items:
            # Pessimistic row locking ensures no other transaction modifies stock concurrently
            product_stmt = (
                select(Product)
                .where(Product.id == item_in.product_id)
                .with_for_update()
            )
            product_res = await db.execute(product_stmt)
            product = product_res.scalar_one_or_none()

            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Product with ID '{item_in.product_id}' was not found in catalog.",
                )

            # Stock sufficiency check for sales
            if invoice_in.invoice_type == "SALE" and product.current_stock < item_in.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Insufficient stock for '{product.name}'. "
                        f"Requested: {item_in.quantity}, Available: {product.current_stock}."
                    ),
                )

            # Determine unit prices (fall back to catalog selling price if override not supplied)
            unit_sell_price = item_in.unit_selling_price or product.selling_price
            unit_cost_price = product.cost_price
            item_gross = unit_sell_price * item_in.quantity

            # Statutory tax calculation
            tax_rate = product.tax_rate
            item_tax = (item_gross * tax_rate) / Decimal("100.00")

            # Final net price for this line item
            item_total = item_gross + item_tax - item_in.discount_amount

            # Accumulate invoice totals
            subtotal += item_gross
            total_tax += item_tax

            # Mutate physical inventory balances
            if invoice_in.invoice_type == "SALE":
                product.current_stock -= item_in.quantity
            elif invoice_in.invoice_type == "SALE_RETURN":
                product.current_stock += item_in.quantity

            # Instantiate persistent line item record
            invoice_item = InvoiceItem(
                product_id=product.id,
                quantity=item_in.quantity,
                unit_cost_price=unit_cost_price,
                unit_selling_price=unit_sell_price,
                tax_rate=tax_rate,
                tax_amount=item_tax,
                discount_amount=item_in.discount_amount,
                total_price=item_total,
            )
            item_entities.append(invoice_item)

        # ---------------------------------------------------------------------
        # Step 2: Compute Overall Financial Balance
        # ---------------------------------------------------------------------
        discount_amount = invoice_in.discount_amount or Decimal("0.00")
        total_amount = max(Decimal("0.00"), subtotal + total_tax - discount_amount)

        # Tender amounts and settlement status
        amount_paid = invoice_in.amount_paid
        if amount_paid is None:
            # Default to full tender payment for fast cashier checkout
            amount_paid = total_amount

        amount_due = max(Decimal("0.00"), total_amount - amount_paid)

        if amount_due == Decimal("0.00"):
            payment_status = "PAID"
        elif amount_paid > Decimal("0.00"):
            payment_status = "PARTIAL"
        else:
            payment_status = "DUE"

        # ---------------------------------------------------------------------
        # Step 3: Instantiate and Persist Invoice Entity
        # ---------------------------------------------------------------------
        invoice = Invoice(
            invoice_number=invoice_number,
            store_id=store_id,
            customer_id=invoice_in.customer_id,
            subtotal=subtotal,
            tax_amount=total_tax,
            discount_amount=discount_amount,
            total_amount=total_amount,
            amount_paid=amount_paid,
            amount_due=amount_due,
            payment_status=payment_status,
            payment_method=invoice_in.payment_method,
            invoice_type=invoice_in.invoice_type,
            notes=invoice_in.notes,
            items=item_entities,
        )
        db.add(invoice)
        await db.flush()  # Generates invoice.id for foreign key attachment

        # ---------------------------------------------------------------------
        # Step 4: Record Tender Payment Receipt
        # ---------------------------------------------------------------------
        if amount_paid > Decimal("0.00"):
            payment = Payment(
                invoice_id=invoice.id,
                amount=amount_paid,
                payment_method=invoice_in.payment_method,
                transaction_reference=f"TXN-{uuid.uuid4().hex[:8].upper()}",
                notes="POS Checkout Initial Tender Payment",
            )
            db.add(payment)

        # ---------------------------------------------------------------------
        # Step 5: Update Customer Ledger if Credit Extended
        # ---------------------------------------------------------------------
        if invoice_in.customer_id and amount_due > Decimal("0.00"):
            cust_stmt = select(Customer).where(Customer.id == invoice_in.customer_id)
            cust_res = await db.execute(cust_stmt)
            customer = cust_res.scalar_one_or_none()
            if customer:
                customer.current_balance += amount_due

        # Commit entire atomic transaction
        await db.commit()

        # Reload with eager loaded items, customer, and payments
        return await cls.get_invoice_by_id(db, invoice.id)  # type: ignore

    @staticmethod
    async def get_invoice_by_id(
        db: AsyncSession, invoice_id: uuid.UUID
    ) -> Optional[Invoice]:
        """
        Retrieves an individual invoice with eagerly loaded items, customer profile, and payments.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            invoice_id (uuid.UUID): Target invoice UUID.

        Returns:
            Optional[Invoice]: Invoice entity if found, None otherwise.
        """
        query = (
            select(Invoice)
            .options(
                selectinload(Invoice.items),
                selectinload(Invoice.payments),
                selectinload(Invoice.customer),
            )
            .where(Invoice.id == invoice_id)
        )
        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def get_invoices(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 50,
        store_id: Optional[uuid.UUID] = None,
        payment_status: Optional[str] = None,
        invoice_type: Optional[str] = None,
        customer_id: Optional[uuid.UUID] = None,
    ) -> List[Invoice]:
        """
        Queries historical invoices with filtering, ordering, and pagination.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            skip (int): Offset pagination index. Defaults to 0.
            limit (int): Maximum batch size. Defaults to 50.
            store_id (Optional[uuid.UUID]): Store outlet UUID to filter by.
            payment_status (Optional[str]): Status filter ('PAID', 'PARTIAL', 'DUE').
            invoice_type (Optional[str]): Transaction category filter ('SALE', 'SALE_RETURN', 'PURCHASE').
            customer_id (Optional[uuid.UUID]): Filter invoices for a specific customer.

        Returns:
            List[Invoice]: Filtered list of historical invoices ordered newest first.
        """
        query = (
            select(Invoice)
            .options(
                selectinload(Invoice.items),
                selectinload(Invoice.payments),
                selectinload(Invoice.customer),
            )
            .order_by(desc(Invoice.created_at))
            .offset(skip)
            .limit(limit)
        )

        filters = []
        if store_id:
            filters.append(Invoice.store_id == store_id)
        if payment_status:
            filters.append(Invoice.payment_status == payment_status)
        if invoice_type:
            filters.append(Invoice.invoice_type == invoice_type)
        if customer_id:
            filters.append(Invoice.customer_id == customer_id)

        if filters:
            query = query.where(*filters)

        result = await db.execute(query)
        return list(result.scalars().all())


# Singleton service instance
billing_service = BillingService()

__all__ = ["BillingService", "billing_service"]

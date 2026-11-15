"""
Retaillet Database Seeding Script.

Populates the PostgreSQL database with realistic demo catalog data, taxonomy categories,
brands, measurement units, customers, vendors, and initial sales transactions.

Usage:
    python -m app.seed
    or
    python app/seed.py

Requirements:
    - PostgreSQL database must exist (default: retaillet_db).
    - Database migrations must be applied (alembic upgrade head).
"""

import asyncio
from datetime import datetime, timedelta
from decimal import Decimal
import sys
import uuid
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.billing import Invoice, InvoiceItem, Payment
from app.models.customer import Customer
from app.models.product import Brand, Category, Product, Unit, Warranty
from app.models.stock import StockAdjustment
from app.models.supplier import Supplier


async def seed_database() -> None:
    """
    Executes an idempotent seed routine, inserting demo catalog and transaction records.
    """
    print("[*] Starting Retaillet Database Seeding Routine...")

    async with AsyncSessionLocal() as session:
        # Check if database already has products to ensure idempotency
        existing_product = await session.execute(select(Product).limit(1))
        if existing_product.scalar_one_or_none():
            print("[!] Database already contains product catalog records. Skipping seed.")
            return

        store_id = uuid.uuid4()
        print(f"[*] Seeding default store outlet: {store_id}")

        # ---------------------------------------------------------------------
        # 1. Measurement Units
        # ---------------------------------------------------------------------
        print("[*] Seeding Measurement Units...")
        unit_pcs = Unit(name="Pieces", short_code="pcs", allow_decimal=False)
        unit_kg = Unit(name="Kilograms", short_code="kg", allow_decimal=True)
        unit_box = Unit(name="Carton Box", short_code="box", allow_decimal=False)
        session.add_all([unit_pcs, unit_kg, unit_box])
        await session.flush()

        # ---------------------------------------------------------------------
        # 2. Manufacturer Brands
        # ---------------------------------------------------------------------
        print("[*] Seeding Manufacturer Brands...")
        brand_apple = Brand(name="Apple", code="BRD-APL", description="Premium Consumer Electronics")
        brand_samsung = Brand(name="Samsung", code="BRD-SAM", description="Electronics & Home Displays")
        brand_logitech = Brand(name="Logitech", code="BRD-LOG", description="Computer Peripherals & Audio")
        brand_nestle = Brand(name="Nestlé", code="BRD-NST", description="Packaged Food & Beverages")
        session.add_all([brand_apple, brand_samsung, brand_logitech, brand_nestle])
        await session.flush()

        # ---------------------------------------------------------------------
        # 3. Taxonomy Categories
        # ---------------------------------------------------------------------
        print("[*] Seeding Taxonomy Categories...")
        cat_elec = Category(name="Electronics", code="CAT-ELEC", description="Smartphones, Displays & Gadgets")
        cat_groc = Category(name="Grocery", code="CAT-GROC", description="Fresh produce and pantry items")
        cat_acc = Category(name="Accessories", code="CAT-ACC", description="Computer and mobile accessories")
        session.add_all([cat_elec, cat_groc, cat_acc])
        await session.flush()

        # ---------------------------------------------------------------------
        # 4. Warranties
        # ---------------------------------------------------------------------
        print("[*] Seeding Warranties...")
        war_1yr = Warranty(name="1 Year Manufacturer Limited", duration_months=12, terms_conditions="Standard parts coverage")
        war_2yr = Warranty(name="2 Year Comprehensive Care", duration_months=24, terms_conditions="Full accidental protection")
        session.add_all([war_1yr, war_2yr])
        await session.flush()

        # ---------------------------------------------------------------------
        # 5. Products Catalog
        # ---------------------------------------------------------------------
        print("[*] Seeding Products Catalog...")
        prod_iphone = Product(
            store_id=store_id,
            sku="IPH15-128",
            barcode="195949012345",
            name="Apple iPhone 15 128GB",
            description="Flagship smartphone with Dynamic Island and A16 Bionic chip.",
            category_id=cat_elec.id,
            brand_id=brand_apple.id,
            unit_id=unit_pcs.id,
            warranty_id=war_1yr.id,
            cost_price=Decimal("580.00"),
            selling_price=Decimal("799.00"),
            tax_rate=Decimal("8.25"),
            current_stock=Decimal("4.00"),  # Triggers low stock alert (<= 5)
            low_stock_threshold=Decimal("5.00"),
            is_active=True,
        )

        prod_tv = Product(
            store_id=store_id,
            sku="SAM-TV65",
            barcode="880609123456",
            name="Samsung 65' 4K OLED TV",
            description="Ultra-thin 4K HDR smart television with Dolby Atmos.",
            category_id=cat_elec.id,
            brand_id=brand_samsung.id,
            unit_id=unit_pcs.id,
            warranty_id=war_2yr.id,
            cost_price=Decimal("890.00"),
            selling_price=Decimal("1299.00"),
            tax_rate=Decimal("8.25"),
            current_stock=Decimal("12.00"),
            low_stock_threshold=Decimal("3.00"),
            is_active=True,
        )

        prod_milk = Product(
            store_id=store_id,
            sku="MILK-ORG",
            barcode="011110123456",
            name="Organic Whole Milk 1 Gal",
            description="Grade A pasteurized organic whole milk.",
            category_id=cat_groc.id,
            brand_id=brand_nestle.id,
            unit_id=unit_pcs.id,
            cost_price=Decimal("2.80"),
            selling_price=Decimal("4.99"),
            tax_rate=Decimal("0.00"),
            current_stock=Decimal("45.00"),
            low_stock_threshold=Decimal("10.00"),
            is_active=True,
        )

        prod_coffee = Product(
            store_id=store_id,
            sku="COF-ARB",
            barcode="022220123456",
            name="Arabica Roast Coffee Beans",
            description="Single-origin medium roast whole bean coffee (1 lb).",
            category_id=cat_groc.id,
            brand_id=brand_nestle.id,
            unit_id=unit_pcs.id,
            cost_price=Decimal("8.20"),
            selling_price=Decimal("14.50"),
            tax_rate=Decimal("5.00"),
            current_stock=Decimal("28.00"),
            low_stock_threshold=Decimal("8.00"),
            is_active=True,
        )

        prod_mouse = Product(
            store_id=store_id,
            sku="LOG-MX3S",
            barcode="097855123456",
            name="Logitech MX Master 3S",
            description="Ergonomic wireless performance mouse with 8K DPI sensor.",
            category_id=cat_acc.id,
            brand_id=brand_logitech.id,
            unit_id=unit_pcs.id,
            warranty_id=war_1yr.id,
            cost_price=Decimal("62.00"),
            selling_price=Decimal("99.00"),
            tax_rate=Decimal("8.25"),
            current_stock=Decimal("19.00"),
            low_stock_threshold=Decimal("5.00"),
            is_active=True,
        )

        session.add_all([prod_iphone, prod_tv, prod_milk, prod_coffee, prod_mouse])
        await session.flush()

        # ---------------------------------------------------------------------
        # 6. Customers (CRM)
        # ---------------------------------------------------------------------
        print("[*] Seeding Customers...")
        cust_john = Customer(
            store_id=store_id,
            name="John Doe",
            email="john.doe@example.com",
            phone="+1-555-0199",
            address="742 Evergreen Terrace, Springfield",
            credit_limit=Decimal("1500.00"),
            current_balance=Decimal("0.00"),
        )
        cust_acme = Customer(
            store_id=store_id,
            name="Acme Corporation",
            email="billing@acme.com",
            phone="+1-555-0200",
            address="100 Enterprise Way, Suite 400, Austin TX",
            tax_id="US-EIN-987654321",
            credit_limit=Decimal("10000.00"),
            current_balance=Decimal("450.00"),
        )
        session.add_all([cust_john, cust_acme])
        await session.flush()

        # ---------------------------------------------------------------------
        # 7. Suppliers
        # ---------------------------------------------------------------------
        print("[*] Seeding Suppliers...")
        supp_tech = Supplier(
            store_id=store_id,
            company_name="Apex Global Electronics Distribution",
            contact_name="Michael Chen",
            email="supply@apexdist.com",
            phone="+1-800-555-0100",
            address="1200 Logistics Blvd, Dallas TX",
            tax_id="US-TAX-12345678",
        )
        session.add(supp_tech)
        await session.flush()

        # ---------------------------------------------------------------------
        # 8. Historical Sample Invoices
        # ---------------------------------------------------------------------
        print("[*] Seeding Sample Invoices...")
        # Invoice 1: Paid POS sale
        inv1_subtotal = Decimal("898.00")
        inv1_tax = (Decimal("799.00") * Decimal("8.25") / Decimal("100.00")) + (Decimal("99.00") * Decimal("8.25") / Decimal("100.00"))
        inv1_total = inv1_subtotal + inv1_tax

        inv1 = Invoice(
            invoice_number=f"INV-{datetime.utcnow().strftime('%Y%m%d')}-00101",
            store_id=store_id,
            customer_id=cust_john.id,
            subtotal=inv1_subtotal,
            tax_amount=inv1_tax,
            discount_amount=Decimal("0.00"),
            total_amount=inv1_total,
            amount_paid=inv1_total,
            amount_due=Decimal("0.00"),
            payment_status="PAID",
            payment_method="CASH",
            invoice_type="SALE",
            notes="Walk-in counter sale",
        )
        session.add(inv1)
        await session.flush()

        item1_1 = InvoiceItem(
            invoice_id=inv1.id,
            product_id=prod_iphone.id,
            quantity=Decimal("1.00"),
            unit_cost_price=prod_iphone.cost_price,
            unit_selling_price=prod_iphone.selling_price,
            tax_rate=prod_iphone.tax_rate,
            tax_amount=(prod_iphone.selling_price * prod_iphone.tax_rate / Decimal("100.00")),
            discount_amount=Decimal("0.00"),
            total_price=prod_iphone.selling_price + (prod_iphone.selling_price * prod_iphone.tax_rate / Decimal("100.00")),
        )
        item1_2 = InvoiceItem(
            invoice_id=inv1.id,
            product_id=prod_mouse.id,
            quantity=Decimal("1.00"),
            unit_cost_price=prod_mouse.cost_price,
            unit_selling_price=prod_mouse.selling_price,
            tax_rate=prod_mouse.tax_rate,
            tax_amount=(prod_mouse.selling_price * prod_mouse.tax_rate / Decimal("100.00")),
            discount_amount=Decimal("0.00"),
            total_price=prod_mouse.selling_price + (prod_mouse.selling_price * prod_mouse.tax_rate / Decimal("100.00")),
        )
        pay1 = Payment(
            invoice_id=inv1.id,
            amount=inv1_total,
            payment_method="CASH",
            transaction_reference="TXN-CASH-00101",
            notes="POS Cash Payment",
        )
        session.add_all([item1_1, item1_2, pay1])

        # Invoice 2: Card POS sale
        inv2_subtotal = Decimal("33.99")
        inv2_tax = Decimal("1.45")
        inv2_total = inv2_subtotal + inv2_tax
        inv2 = Invoice(
            invoice_number=f"INV-{datetime.utcnow().strftime('%Y%m%d')}-00102",
            store_id=store_id,
            customer_id=cust_john.id,
            subtotal=inv2_subtotal,
            tax_amount=inv2_tax,
            discount_amount=Decimal("0.00"),
            total_amount=inv2_total,
            amount_paid=inv2_total,
            amount_due=Decimal("0.00"),
            payment_status="PAID",
            payment_method="CARD",
            invoice_type="SALE",
            notes="Grocery basket checkout",
        )
        session.add(inv2)
        await session.flush()

        item2_1 = InvoiceItem(
            invoice_id=inv2.id,
            product_id=prod_coffee.id,
            quantity=Decimal("2.00"),
            unit_cost_price=prod_coffee.cost_price,
            unit_selling_price=prod_coffee.selling_price,
            tax_rate=prod_coffee.tax_rate,
            tax_amount=Decimal("1.45"),
            discount_amount=Decimal("0.00"),
            total_price=Decimal("30.45"),
        )
        pay2 = Payment(
            invoice_id=inv2.id,
            amount=inv2_total,
            payment_method="CARD",
            transaction_reference="TXN-CARD-987654",
            notes="Visa Credit Authorization",
        )
        session.add_all([item2_1, pay2])

        # ---------------------------------------------------------------------
        # 9. Stock Adjustment Audit Record
        # ---------------------------------------------------------------------
        print("[*] Seeding Stock Adjustment Audit...")
        adj = StockAdjustment(
            store_id=store_id,
            product_id=prod_milk.id,
            quantity_adjusted=Decimal("-2.00"),
            reason="EXPIRY",
            notes="Expired dairy carton removed during morning lot audit",
            adjusted_by="Store Inventory Manager",
        )
        session.add(adj)

        # Commit all seeded records
        await session.commit()
        print("[+] Retaillet database successfully seeded with demo catalog & transactions!")


if __name__ == "__main__":
    try:
        asyncio.run(seed_database())
    except Exception as exc:
        print(f"[!] Seeding failed: {exc}", file=sys.stderr)
        sys.exit(1)

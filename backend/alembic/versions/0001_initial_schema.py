"""
Initial schema migration for Retaillet Enterprise.

Revision ID: 0001_initial_schema
Revises: None
Create Date: 2026-11-15 10:00:00.000000

Defines the core 13 relational tables, indexes, and foreign key cascading rules:
    1. categories: Hierarchical taxonomy tree with parent_id foreign key.
    2. brands: Manufacturer and corporate brand entities.
    3. units: Measurement units (Pieces, Kilograms, Cartons) with fractional toggle.
    4. variant_attributes: Product attributes (Storage, Color, Dimensions).
    5. warranties: Warranty policies and coverage terms.
    6. customers: Customer CRM accounts, credit limits, and ledger balances.
    7. suppliers: Procurement vendors and wholesale distributors.
    8. products: Master inventory catalog with pricing, taxes, and stock levels.
    9. invoices: Sales, returns, and purchase transaction records.
    10. invoice_items: Line-item breakdowns with unit costs, selling prices, and taxes.
    11. payments: Tender receipts and payment installments.
    12. stock_adjustments: Shrinkage write-offs, damages, and audit corrections.
    13. stock_transfers: Inter-branch store-to-store logistics manifests.
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# Revision identifiers, used by Alembic
revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Applies the initial relational schema migration.
    """
    # -------------------------------------------------------------------------
    # 1. Categories Table (Hierarchical Taxonomy)
    # -------------------------------------------------------------------------
    op.create_table(
        "categories",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(length=128), nullable=False),
        sa.Column("code", sa.String(length=64), nullable=False, unique=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "parent_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("categories.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_categories_name"), "categories", ["name"], unique=False)
    op.create_index(op.f("ix_categories_code"), "categories", ["code"], unique=True)

    # -------------------------------------------------------------------------
    # 2. Brands Table (Manufacturer Brands)
    # -------------------------------------------------------------------------
    op.create_table(
        "brands",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(length=128), nullable=False),
        sa.Column("code", sa.String(length=64), nullable=False, unique=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_brands_name"), "brands", ["name"], unique=False)
    op.create_index(op.f("ix_brands_code"), "brands", ["code"], unique=True)

    # -------------------------------------------------------------------------
    # 3. Units Table (Measurement Units)
    # -------------------------------------------------------------------------
    op.create_table(
        "units",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(length=64), nullable=False),
        sa.Column("short_code", sa.String(length=16), nullable=False, unique=True),
        sa.Column("allow_decimal", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # -------------------------------------------------------------------------
    # 4. Variant Attributes Table (Attributes & Specifications)
    # -------------------------------------------------------------------------
    op.create_table(
        "variant_attributes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(length=64), nullable=False),
        sa.Column("values", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_variant_attributes_name"), "variant_attributes", ["name"], unique=False)

    # -------------------------------------------------------------------------
    # 5. Warranties Table (Warranty Policies)
    # -------------------------------------------------------------------------
    op.create_table(
        "warranties",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(length=128), nullable=False),
        sa.Column("duration_months", sa.Integer(), server_default="12", nullable=False),
        sa.Column("terms_conditions", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # -------------------------------------------------------------------------
    # 6. Customers Table (CRM Profiles & Accounts Receivable)
    # -------------------------------------------------------------------------
    op.create_table(
        "customers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("store_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=128), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("phone", sa.String(length=32), nullable=True),
        sa.Column("address", sa.Text(), nullable=True),
        sa.Column("tax_id", sa.String(length=64), nullable=True),
        sa.Column("credit_limit", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("current_balance", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_customers_store_id"), "customers", ["store_id"], unique=False)
    op.create_index(op.f("ix_customers_name"), "customers", ["name"], unique=False)
    op.create_index(op.f("ix_customers_email"), "customers", ["email"], unique=False)
    op.create_index(op.f("ix_customers_phone"), "customers", ["phone"], unique=False)

    # -------------------------------------------------------------------------
    # 7. Suppliers Table (Vendors & Distributors)
    # -------------------------------------------------------------------------
    op.create_table(
        "suppliers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("store_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("company_name", sa.String(length=255), nullable=False),
        sa.Column("contact_name", sa.String(length=128), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("phone", sa.String(length=32), nullable=True),
        sa.Column("address", sa.Text(), nullable=True),
        sa.Column("tax_id", sa.String(length=64), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_suppliers_store_id"), "suppliers", ["store_id"], unique=False)
    op.create_index(op.f("ix_suppliers_company_name"), "suppliers", ["company_name"], unique=False)
    op.create_index(op.f("ix_suppliers_email"), "suppliers", ["email"], unique=False)
    op.create_index(op.f("ix_suppliers_phone"), "suppliers", ["phone"], unique=False)

    # -------------------------------------------------------------------------
    # 8. Products Table (Master Catalog)
    # -------------------------------------------------------------------------
    op.create_table(
        "products",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("store_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("sku", sa.String(length=64), nullable=False, unique=True),
        sa.Column("barcode", sa.String(length=128), nullable=True, unique=True),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "category_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("categories.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "brand_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("brands.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "unit_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("units.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "warranty_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("warranties.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("cost_price", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("selling_price", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("tax_rate", sa.Numeric(precision=5, scale=2), server_default="0.00", nullable=False),
        sa.Column("current_stock", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("low_stock_threshold", sa.Numeric(precision=12, scale=2), server_default="5.00", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_products_store_id"), "products", ["store_id"], unique=False)
    op.create_index(op.f("ix_products_sku"), "products", ["sku"], unique=True)
    op.create_index(op.f("ix_products_barcode"), "products", ["barcode"], unique=True)
    op.create_index(op.f("ix_products_name"), "products", ["name"], unique=False)

    # -------------------------------------------------------------------------
    # 9. Invoices Table (Transaction Ledger)
    # -------------------------------------------------------------------------
    op.create_table(
        "invoices",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("invoice_number", sa.String(length=64), nullable=False, unique=True),
        sa.Column("store_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "customer_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("customers.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("subtotal", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("tax_amount", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("discount_amount", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("total_amount", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("amount_paid", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("amount_due", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("payment_status", sa.String(length=32), server_default="PAID", nullable=False),
        sa.Column("payment_method", sa.String(length=32), server_default="CASH", nullable=False),
        sa.Column("invoice_type", sa.String(length=32), server_default="SALE", nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_invoices_invoice_number"), "invoices", ["invoice_number"], unique=True)
    op.create_index(op.f("ix_invoices_store_id"), "invoices", ["store_id"], unique=False)
    op.create_index(op.f("ix_invoices_customer_id"), "invoices", ["customer_id"], unique=False)
    op.create_index(op.f("ix_invoices_payment_status"), "invoices", ["payment_status"], unique=False)
    op.create_index(op.f("ix_invoices_invoice_type"), "invoices", ["invoice_type"], unique=False)

    # -------------------------------------------------------------------------
    # 10. Invoice Items Table (Line Items)
    # -------------------------------------------------------------------------
    op.create_table(
        "invoice_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "invoice_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("invoices.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "product_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("products.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("quantity", sa.Numeric(precision=12, scale=2), server_default="1.00", nullable=False),
        sa.Column("unit_cost_price", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("unit_selling_price", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("tax_rate", sa.Numeric(precision=5, scale=2), server_default="0.00", nullable=False),
        sa.Column("tax_amount", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("discount_amount", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("total_price", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_invoice_items_invoice_id"), "invoice_items", ["invoice_id"], unique=False)
    op.create_index(op.f("ix_invoice_items_product_id"), "invoice_items", ["product_id"], unique=False)

    # -------------------------------------------------------------------------
    # 11. Payments Table (Tender Receipts & Installments)
    # -------------------------------------------------------------------------
    op.create_table(
        "payments",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "invoice_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("invoices.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("amount", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("payment_method", sa.String(length=32), server_default="CASH", nullable=False),
        sa.Column("transaction_reference", sa.String(length=128), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_payments_invoice_id"), "payments", ["invoice_id"], unique=False)

    # -------------------------------------------------------------------------
    # 12. Stock Adjustments Table (Loss & Count Audit)
    # -------------------------------------------------------------------------
    op.create_table(
        "stock_adjustments",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("store_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "product_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("products.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("quantity_adjusted", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("reason", sa.String(length=64), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("adjusted_by", sa.String(length=128), server_default="Store Manager", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_stock_adjustments_store_id"), "stock_adjustments", ["store_id"], unique=False)
    op.create_index(op.f("ix_stock_adjustments_product_id"), "stock_adjustments", ["product_id"], unique=False)
    op.create_index(op.f("ix_stock_adjustments_reason"), "stock_adjustments", ["reason"], unique=False)

    # -------------------------------------------------------------------------
    # 13. Stock Transfers Table (Inter-Branch Logistics)
    # -------------------------------------------------------------------------
    op.create_table(
        "stock_transfers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("transfer_number", sa.String(length=64), nullable=False, unique=True),
        sa.Column("source_store_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("destination_store_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "product_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("products.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("quantity", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("status", sa.String(length=32), server_default="PENDING", nullable=False),
        sa.Column("transferred_by", sa.String(length=128), nullable=True),
        sa.Column("received_by", sa.String(length=128), nullable=True),
        sa.Column("transfer_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("received_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(op.f("ix_stock_transfers_transfer_number"), "stock_transfers", ["transfer_number"], unique=True)
    op.create_index(op.f("ix_stock_transfers_source_store_id"), "stock_transfers", ["source_store_id"], unique=False)
    op.create_index(op.f("ix_stock_transfers_destination_store_id"), "stock_transfers", ["destination_store_id"], unique=False)
    op.create_index(op.f("ix_stock_transfers_product_id"), "stock_transfers", ["product_id"], unique=False)
    op.create_index(op.f("ix_stock_transfers_status"), "stock_transfers", ["status"], unique=False)


def downgrade() -> None:
    """
    Rolls back the initial schema migration in reverse order of foreign key dependencies.
    """
    op.drop_table("stock_transfers")
    op.drop_table("stock_adjustments")
    op.drop_table("payments")
    op.drop_table("invoice_items")
    op.drop_table("invoices")
    op.drop_table("products")
    op.drop_table("suppliers")
    op.drop_table("customers")
    op.drop_table("warranties")
    op.drop_table("variant_attributes")
    op.drop_table("units")
    op.drop_table("brands")
    op.drop_table("categories")

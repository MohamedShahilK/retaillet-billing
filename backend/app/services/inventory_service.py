"""
Retaillet Inventory Management & Stock Operations Service.

Handles product catalog indexing, low-stock threshold monitoring,
manual inventory shrinkage adjustments, and inter-branch transfer logistics.

Operational Safety Guarantees:
    - Uniqueness Enforcement: Verifies SKU and barcode uniqueness prior to product persistence.
    - Pessimistic Row Locking: Adjustments and transfers lock product records to ensure sequential inventory updates.
    - Transfer Verification: Validates source warehouse stock availability before creating transfer manifests.
"""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid
from fastapi import HTTPException, status
from sqlalchemy import desc, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.product import Category, Product
from app.models.stock import StockAdjustment, StockTransfer
from app.schemas.product import CategoryCreate, ProductCreate, ProductUpdate
from app.schemas.stock import StockAdjustmentCreate, StockTransferCreate


class InventoryService:
    """
    Business Service Managing Product Catalog & Stock Operations.

    Encapsulates all logic for SKU management, reorder alerts, physical inventory
    reconciliation, and store-to-store logistics.
    """

    # -------------------------------------------------------------------------
    # Product Catalog Methods
    # -------------------------------------------------------------------------
    @staticmethod
    async def get_products(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 50,
        store_id: Optional[uuid.UUID] = None,
        category_id: Optional[uuid.UUID] = None,
        search: Optional[str] = None,
    ) -> List[Product]:
        """
        Retrieves a paginated list of products with associated taxonomy relationships.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            skip (int): Offset pagination index. Defaults to 0.
            limit (int): Batch size. Defaults to 50.
            store_id (Optional[uuid.UUID]): Store outlet UUID filter.
            category_id (Optional[uuid.UUID]): Category UUID filter.
            search (Optional[str]): Text search pattern across name, SKU, or barcode.

        Returns:
            List[Product]: List of active catalog products.
        """
        query = (
            select(Product)
            .options(
                selectinload(Product.category),
                selectinload(Product.brand),
                selectinload(Product.unit),
                selectinload(Product.warranty),
            )
            .order_by(desc(Product.created_at))
            .offset(skip)
            .limit(limit)
        )

        filters = [Product.is_active.is_(True)]
        if store_id:
            filters.append(Product.store_id == store_id)
        if category_id:
            filters.append(Product.category_id == category_id)
        if search:
            search_pattern = f"%{search}%"
            filters.append(
                or_(
                    Product.name.ilike(search_pattern),
                    Product.sku.ilike(search_pattern),
                    Product.barcode.ilike(search_pattern),
                )
            )

        query = query.where(*filters)
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def get_product_by_id(
        db: AsyncSession, product_id: uuid.UUID
    ) -> Optional[Product]:
        """
        Fetches an individual product by UUID with eager loaded taxonomy relationships.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            product_id (uuid.UUID): Target product UUID.

        Returns:
            Optional[Product]: Product entity if found, None otherwise.
        """
        query = (
            select(Product)
            .options(
                selectinload(Product.category),
                selectinload(Product.brand),
                selectinload(Product.unit),
                selectinload(Product.warranty),
            )
            .where(Product.id == product_id)
        )
        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def create_product(
        db: AsyncSession, product_in: ProductCreate
    ) -> Product:
        """
        Creates a new product record in the catalog after verifying SKU and barcode uniqueness.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            product_in (ProductCreate): Validated product creation payload.

        Returns:
            Product: Newly created and committed Product entity.

        Raises:
            HTTPException (400): If SKU or Barcode is already registered in the database.
        """
        # Step 1: Verify SKU uniqueness
        sku_check = await db.execute(
            select(Product).where(Product.sku == product_in.sku)
        )
        if sku_check.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product with SKU '{product_in.sku}' already exists.",
            )

        # Step 2: Verify Barcode uniqueness if barcode is provided
        if product_in.barcode:
            barcode_check = await db.execute(
                select(Product).where(Product.barcode == product_in.barcode)
            )
            if barcode_check.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Product with Barcode '{product_in.barcode}' already exists.",
                )

        product_data = product_in.model_dump()
        if not product_data.get("store_id"):
            product_data["store_id"] = uuid.uuid4()

        product = Product(**product_data)
        db.add(product)
        await db.commit()
        await db.refresh(product)
        return await InventoryService.get_product_by_id(db, product.id)  # type: ignore

    @staticmethod
    async def update_product(
        db: AsyncSession, product_id: uuid.UUID, product_in: ProductUpdate
    ) -> Product:
        """
        Updates an existing product catalog entity.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            product_id (uuid.UUID): Target product UUID.
            product_in (ProductUpdate): Sparse update payload with modified fields.

        Returns:
            Product: Refreshed Product entity.

        Raises:
            HTTPException (404): If product ID does not exist.
        """
        product = await InventoryService.get_product_by_id(db, product_id)
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with ID '{product_id}' not found.",
            )

        update_data = product_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(product, field, value)

        await db.commit()
        await db.refresh(product)
        return product

    @staticmethod
    async def get_low_stock_products(
        db: AsyncSession, store_id: Optional[uuid.UUID] = None
    ) -> List[Product]:
        """
        Returns all catalog items whose on-hand inventory is at or beneath reorder thresholds.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            store_id (Optional[uuid.UUID]): Store outlet UUID filter.

        Returns:
            List[Product]: Products requiring replenishment, ordered lowest stock first.
        """
        query = (
            select(Product)
            .options(
                selectinload(Product.category),
                selectinload(Product.brand),
                selectinload(Product.unit),
                selectinload(Product.warranty),
            )
            .where(
                Product.is_active.is_(True),
                Product.current_stock <= Product.low_stock_threshold,
            )
            .order_by(Product.current_stock.asc())
        )
        if store_id:
            query = query.where(Product.store_id == store_id)

        result = await db.execute(query)
        return list(result.scalars().all())

    # -------------------------------------------------------------------------
    # Taxonomy Categories
    # -------------------------------------------------------------------------
    @staticmethod
    async def get_categories(db: AsyncSession) -> List[Category]:
        """
        Fetches all active taxonomy categories ordered alphabetically by name.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.

        Returns:
            List[Category]: All active categories.
        """
        result = await db.execute(
            select(Category).where(Category.is_active.is_(True)).order_by(Category.name)
        )
        return list(result.scalars().all())

    @staticmethod
    async def create_category(db: AsyncSession, cat_in: CategoryCreate) -> Category:
        """
        Creates a new product taxonomy category.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            cat_in (CategoryCreate): Category creation payload.

        Returns:
            Category: Newly persisted Category entity.

        Raises:
            HTTPException (400): If category code is already registered.
        """
        code_check = await db.execute(
            select(Category).where(Category.code == cat_in.code)
        )
        if code_check.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Category with code '{cat_in.code}' already exists.",
            )

        category = Category(**cat_in.model_dump())
        db.add(category)
        await db.commit()
        await db.refresh(category)
        return category

    # -------------------------------------------------------------------------
    # Stock Adjustments & Transfers
    # -------------------------------------------------------------------------
    @staticmethod
    async def create_stock_adjustment(
        db: AsyncSession, adjustment_in: StockAdjustmentCreate
    ) -> StockAdjustment:
        """
        Logs a physical inventory adjustment and mutates current stock balance.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            adjustment_in (StockAdjustmentCreate): Adjustment delta and reason code.

        Returns:
            StockAdjustment: Persisted audit record.

        Raises:
            HTTPException (404): If the target product is not found.
        """
        # Lock target product to safely apply stock delta
        product_stmt = (
            select(Product)
            .where(Product.id == adjustment_in.product_id)
            .with_for_update()
        )
        product_res = await db.execute(product_stmt)
        product = product_res.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product '{adjustment_in.product_id}' not found.",
            )

        # Apply positive or negative stock delta
        product.current_stock += adjustment_in.quantity_adjusted

        adjustment_data = adjustment_in.model_dump()
        if not adjustment_data.get("store_id"):
            adjustment_data["store_id"] = product.store_id

        adjustment = StockAdjustment(**adjustment_data)
        db.add(adjustment)
        await db.commit()
        await db.refresh(adjustment)
        return adjustment

    @staticmethod
    async def create_stock_transfer(
        db: AsyncSession, transfer_in: StockTransferCreate
    ) -> StockTransfer:
        """
        Initiates an inter-branch transfer manifest and reserves stock from the source store.

        Args:
            db (AsyncSession): Active SQLAlchemy database session.
            transfer_in (StockTransferCreate): Transfer parameters and routing stores.

        Returns:
            StockTransfer: Newly created transfer manifest with status 'IN_TRANSIT'.

        Raises:
            HTTPException (404): If product is not found.
            HTTPException (400): If source store has insufficient on-hand stock.
        """
        # Lock target product at source store
        product_stmt = (
            select(Product)
            .where(Product.id == transfer_in.product_id)
            .with_for_update()
        )
        product_res = await db.execute(product_stmt)
        product = product_res.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product '{transfer_in.product_id}' not found.",
            )

        # Inventory reservation check
        if product.current_stock < transfer_in.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Insufficient stock at source store. "
                    f"Available: {product.current_stock}, Requested: {transfer_in.quantity}."
                ),
            )

        # Deduct from source store inventory
        product.current_stock -= transfer_in.quantity

        transfer_number = f"TRF-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

        transfer = StockTransfer(
            transfer_number=transfer_number,
            source_store_id=transfer_in.source_store_id,
            destination_store_id=transfer_in.destination_store_id,
            product_id=transfer_in.product_id,
            quantity=transfer_in.quantity,
            status="IN_TRANSIT",
            transferred_by=transfer_in.transferred_by or "Store Logistics Manager",
            transfer_date=datetime.utcnow(),
            notes=transfer_in.notes,
        )
        db.add(transfer)
        await db.commit()
        await db.refresh(transfer)
        return transfer


# Singleton service instance
inventory_service = InventoryService()

__all__ = ["InventoryService", "inventory_service"]

"""
Retaillet Product Catalog & Inventory REST API Endpoints.

Handles product listing, creation, single-item lookup, updating, and low-stock auditing.

Endpoints:
    - GET /api/v1/products: Paginated list of catalog products with search and category filtering.
    - POST /api/v1/products: Registers a new SKU/barcode product item in the inventory catalog.
    - GET /api/v1/products/low-stock: Returns items needing replenishment (current_stock <= threshold).
    - GET /api/v1/products/categories: Retrieves active taxonomy categories.
    - POST /api/v1/products/categories: Registers a new taxonomy category.
    - GET /api/v1/products/{product_id}: Retrieves a single product by UUID with full details.
    - PUT /api/v1/products/{product_id}: Updates fields on an existing product catalog item.
"""

from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.product import (
    CategoryCreate,
    CategoryRead,
    ProductCreate,
    ProductRead,
    ProductUpdate,
)
from app.services.inventory_service import inventory_service

# Initialize modular APIRouter with tag categorization
router = APIRouter(prefix="/products", tags=["Product Catalog"])


@router.get(
    "",
    response_model=List[ProductRead],
    status_code=status.HTTP_200_OK,
    summary="List Catalog Products",
    description="Retrieves a paginated list of catalog products with optional search and category filters.",
)
async def list_products(
    skip: int = Query(0, ge=0, description="Offset pagination index"),
    limit: int = Query(50, ge=1, le=200, description="Page batch size (1 to 200)"),
    store_id: Optional[uuid.UUID] = Query(None, description="Filter by store outlet UUID"),
    category_id: Optional[uuid.UUID] = Query(None, description="Filter by category UUID"),
    search: Optional[str] = Query(None, description="Search term across name, SKU, or barcode"),
    db: AsyncSession = Depends(get_db),
) -> List[ProductRead]:
    """
    HTTP GET handler querying catalog products.

    Args:
        skip (int): Offset pagination index.
        limit (int): Batch size.
        store_id (Optional[uuid.UUID]): Store outlet UUID filter.
        category_id (Optional[uuid.UUID]): Category UUID filter.
        search (Optional[str]): Search keyword.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        List[ProductRead]: Array of product items with related taxonomy entities.
    """
    return await inventory_service.get_products(
        db, skip=skip, limit=limit, store_id=store_id, category_id=category_id, search=search
    )


@router.post(
    "",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create New Product",
    description="Registers a new SKU/barcode product item in the inventory catalog.",
)
async def create_product(
    product_in: ProductCreate,
    db: AsyncSession = Depends(get_db),
) -> ProductRead:
    """
    HTTP POST handler creating a new catalog product item.

    Args:
        product_in (ProductCreate): Validated product creation payload.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        ProductRead: Newly persisted Product entity.

    Raises:
        HTTPException (400): If SKU or Barcode is already registered in the catalog.
    """
    return await inventory_service.create_product(db, product_in)


@router.get(
    "/low-stock",
    response_model=List[ProductRead],
    status_code=status.HTTP_200_OK,
    summary="List Low Stock Warning Items",
    description="Returns all products whose current stock level is less than or equal to their low stock threshold.",
)
async def list_low_stock_products(
    store_id: Optional[uuid.UUID] = Query(None, description="Filter by store outlet UUID"),
    db: AsyncSession = Depends(get_db),
) -> List[ProductRead]:
    """
    HTTP GET handler retrieving products requiring replenishment.

    Args:
        store_id (Optional[uuid.UUID]): Store outlet UUID filter.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        List[ProductRead]: Array of low-stock products.
    """
    return await inventory_service.get_low_stock_products(db, store_id=store_id)


@router.get(
    "/categories",
    response_model=List[CategoryRead],
    status_code=status.HTTP_200_OK,
    summary="List Taxonomy Categories",
    description="Returns all registered taxonomy categories ordered alphabetically.",
)
async def list_categories(
    db: AsyncSession = Depends(get_db),
) -> List[CategoryRead]:
    """
    HTTP GET handler returning all taxonomy categories.

    Args:
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        List[CategoryRead]: Array of active Category entities.
    """
    return await inventory_service.get_categories(db)


@router.post(
    "/categories",
    response_model=CategoryRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Taxonomy Category",
    description="Registers a new product category in the taxonomy hierarchy.",
)
async def create_category(
    cat_in: CategoryCreate,
    db: AsyncSession = Depends(get_db),
) -> CategoryRead:
    """
    HTTP POST handler creating a new taxonomy category.

    Args:
        cat_in (CategoryCreate): Category creation payload.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        CategoryRead: Newly persisted Category entity.

    Raises:
        HTTPException (400): If category code already exists.
    """
    return await inventory_service.create_category(db, cat_in)


@router.get(
    "/{product_id}",
    response_model=ProductRead,
    status_code=status.HTTP_200_OK,
    summary="Get Product by UUID",
    description="Retrieves a single product with full category, brand, and unit details.",
)
async def get_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> ProductRead:
    """
    HTTP GET handler retrieving a single product entity by UUID.

    Args:
        product_id (uuid.UUID): Target product UUID.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        ProductRead: Product entity.

    Raises:
        HTTPException (404): If product with specified UUID does not exist.
    """
    product = await inventory_service.get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with ID '{product_id}' was not found.",
        )
    return product


@router.put(
    "/{product_id}",
    response_model=ProductRead,
    status_code=status.HTTP_200_OK,
    summary="Update Product",
    description="Updates fields on an existing product catalog item.",
)
async def update_product(
    product_id: uuid.UUID,
    product_in: ProductUpdate,
    db: AsyncSession = Depends(get_db),
) -> ProductRead:
    """
    HTTP PUT handler updating fields on an existing product entity.

    Args:
        product_id (uuid.UUID): Target product UUID.
        product_in (ProductUpdate): Sparse update payload.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        ProductRead: Refreshed Product entity.

    Raises:
        HTTPException (404): If product with specified UUID does not exist.
    """
    return await inventory_service.update_product(db, product_id, product_in)


__all__ = ["router"]

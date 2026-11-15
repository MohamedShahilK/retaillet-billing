"""
Retaillet Customer Relationship Management (CRM) API Endpoints.

Handles customer profile onboarding, listing, balance audits, and updates.

Endpoints:
    - GET /api/v1/customers: Paginated customer directory with search across name, email, and phone.
    - POST /api/v1/customers: Onboards a new retail customer or enterprise wholesale account.
    - GET /api/v1/customers/{customer_id}: Looks up a customer profile by UUID.
    - PUT /api/v1/customers/{customer_id}: Modifies customer contact details, credit limits, or status.
"""

from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.customer import Customer
from app.schemas.customer import CustomerCreate, CustomerRead, CustomerUpdate

# Initialize modular APIRouter with tag categorization
router = APIRouter(prefix="/customers", tags=["Customer Management"])


@router.get(
    "",
    response_model=List[CustomerRead],
    status_code=status.HTTP_200_OK,
    summary="List Customers",
    description="Retrieves a paginated list of customers with search and store filters.",
)
async def list_customers(
    skip: int = Query(0, ge=0, description="Offset pagination index"),
    limit: int = Query(50, ge=1, le=200, description="Page batch size (1 to 200)"),
    store_id: Optional[uuid.UUID] = Query(None, description="Filter by store outlet UUID"),
    search: Optional[str] = Query(None, description="Search keyword across name, email, or phone"),
    db: AsyncSession = Depends(get_db),
) -> List[CustomerRead]:
    """
    HTTP GET handler querying registered customers.

    Args:
        skip (int): Offset pagination index.
        limit (int): Batch size.
        store_id (Optional[uuid.UUID]): Store outlet UUID filter.
        search (Optional[str]): Keyword matching customer name, email, or phone.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        List[CustomerRead]: Filtered list of customers.
    """
    query = (
        select(Customer)
        .order_by(desc(Customer.created_at))
        .offset(skip)
        .limit(limit)
    )
    filters = [Customer.is_active.is_(True)]
    if store_id:
        filters.append(Customer.store_id == store_id)
    if search:
        pattern = f"%{search}%"
        filters.append(
            or_(
                Customer.name.ilike(pattern),
                Customer.email.ilike(pattern),
                Customer.phone.ilike(pattern),
            )
        )

    query = query.where(*filters)
    result = await db.execute(query)
    return list(result.scalars().all())


@router.post(
    "",
    response_model=CustomerRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create New Customer Profile",
    description="Onboards a new retail customer or enterprise wholesale buyer.",
)
async def create_customer(
    customer_in: CustomerCreate,
    db: AsyncSession = Depends(get_db),
) -> CustomerRead:
    """
    HTTP POST handler onboarding a new customer profile.

    Args:
        customer_in (CustomerCreate): Validated customer creation payload.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        CustomerRead: Newly persisted Customer entity.

    Raises:
        HTTPException (400): If phone number is already registered to another customer.
    """
    # Check phone uniqueness if provided
    if customer_in.phone:
        check_phone = await db.execute(
            select(Customer).where(Customer.phone == customer_in.phone)
        )
        if check_phone.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Customer with phone number '{customer_in.phone}' already exists.",
            )

    customer_data = customer_in.model_dump()
    if not customer_data.get("store_id"):
        customer_data["store_id"] = uuid.uuid4()

    customer = Customer(**customer_data)
    db.add(customer)
    await db.commit()
    await db.refresh(customer)
    return customer


@router.get(
    "/{customer_id}",
    response_model=CustomerRead,
    status_code=status.HTTP_200_OK,
    summary="Get Customer Profile by UUID",
    description="Retrieves a customer profile and credit balance by UUID.",
)
async def get_customer(
    customer_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> CustomerRead:
    """
    HTTP GET handler retrieving a single customer entity by UUID.

    Args:
        customer_id (uuid.UUID): Target customer UUID.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        CustomerRead: Customer entity.

    Raises:
        HTTPException (404): If customer with specified UUID does not exist.
    """
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with ID '{customer_id}' was not found.",
        )
    return customer


@router.put(
    "/{customer_id}",
    response_model=CustomerRead,
    status_code=status.HTTP_200_OK,
    summary="Update Customer Profile",
    description="Modifies customer contact details, tax ID, or credit limits.",
)
async def update_customer(
    customer_id: uuid.UUID,
    customer_in: CustomerUpdate,
    db: AsyncSession = Depends(get_db),
) -> CustomerRead:
    """
    HTTP PUT handler updating fields on an existing customer profile.

    Args:
        customer_id (uuid.UUID): Target customer UUID.
        customer_in (CustomerUpdate): Sparse update payload.
        db (AsyncSession): Injected asynchronous database session.

    Returns:
        CustomerRead: Refreshed Customer entity.

    Raises:
        HTTPException (404): If customer with specified UUID does not exist.
    """
    result = await db.execute(
        select(Customer).where(Customer.id == customer_id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with ID '{customer_id}' was not found.",
        )

    update_data = customer_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(customer, field, val)

    await db.commit()
    await db.refresh(customer)
    return customer


__all__ = ["router"]

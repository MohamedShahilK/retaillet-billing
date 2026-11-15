# Retaillet Backend Technical Architecture & API Specification

> **System Component:** Retaillet Enterprise REST API Engine  
> **Framework:** FastAPI (Asynchronous ASGI)  
> **Database:** PostgreSQL 14+ via SQLAlchemy 2.0 (`asyncpg` driver)  
> **Migrations:** Alembic (Async runner)  
> **Validation:** Pydantic v2  
> **Version:** 1.0.0

---

## 1. System Architecture & Topology

Retaillet's backend is structured as an asynchronous, layered, micro-service ready monolith. It decouples HTTP routing, request validation, business transaction processing, and data persistence into cleanly separated layers.

```
                              +--------------------------------------+
                              |    Client Applications / Frontend    |
                              |  (Next.js App / POS Terminal / App)  |
                              +------------------+-------------------+
                                                 |
                                         HTTPS / JSON REST
                                                 |
+------------------------------------------------v------------------------------------------------+
| Retaillet FastAPI Application Container                                                         |
|                                                                                                 |
|   +------------------------------------------------------------------------------------------+  |
|   | API Router Layer (`app/api/v1/`)                                                         |  |
|   |  - `/dashboard`: KPI Aggregation, Sales/Purchase Charts, Overall Stats, Customer Retention|  |
|   |  - `/products`: Catalog CRUD, Search, Low-Stock Alerts, Categories                       |  |
|   |  - `/invoices`: POS Atomic Checkout, Invoicing Ledger, Payments                          |  |
|   |  - `/customers`: CRM Profiles, Credit Limits, Balances                                   |  |
|   |  - `/stock`: Shrinkage Adjustments, Inter-Branch Logistics Transfers                     |  |
|   +------------------------------------------------------------------------------------------+  |
|                                                 |                                               |
|   +---------------------------------------------v--------------------------------------------+  |
|   | Service Layer (`app/services/`)                                                          |  |
|   |  - `DashboardService`: High-efficiency database aggregates, COGS & margin calculation    |  |
|   |  - `BillingService`: Atomic row-locking checkout, stock deduction, tax/discount math     |  |
|   |  - `InventoryService`: Stock balancing, reserve logic, SKU audit trail                   |  |
|   +------------------------------------------------------------------------------------------+  |
|                                                 |                                               |
|   +---------------------------------------------v--------------------------------------------+  |
|   | Data Access & ORM Layer (`app/models/` & `app/core/database.py`)                         |  |
|   |  - SQLAlchemy 2.0 Declarative Async Models (`Mapped`, `mapped_column`, `relationship`)   |  |
|   |  - Async Engine (`create_async_engine`) with Connection Pooling & Health Pre-Pings       |  |
|   +------------------------------------------------------------------------------------------+  |
+------------------------------------------------+------------------------------------------------+
                                                 |
                                     Asynchronous TCP (`asyncpg`)
                                                 |
                              +------------------v-------------------+
                              |         PostgreSQL Database          |
                              |  - Relational Schema (13 Tables)     |
                              |  - ACID Compliant Transactions       |
                              |  - Alembic Version Tracking          |
                              +--------------------------------------+
```

---

## 2. Entity-Relationship & Schema Architecture

The database model incorporates 13 relational tables enforcing referential integrity, foreign key cascading policies, and indexing on critical lookup keys (`sku`, `barcode`, `invoice_number`, `store_id`).

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    STORE ||--o{ PRODUCT : owns
    STORE ||--o{ CUSTOMER : registers
    STORE ||--o{ SUPPLIER : contracts
    STORE ||--o{ INVOICE : records
    
    CATEGORY ||--o{ CATEGORY : parent_of
    CATEGORY ||--o{ PRODUCT : classifies
    BRAND ||--o{ PRODUCT : manufactures
    UNIT ||--o{ PRODUCT : measures
    WARRANTY ||--o{ PRODUCT : covers
    
    CUSTOMER ||--o{ INVOICE : billed_to
    INVOICE ||--|{ INVOICE_ITEM : contains
    INVOICE ||--o{ PAYMENT : tenders
    PRODUCT ||--o{ INVOICE_ITEM : sold_in
    
    PRODUCT ||--o{ STOCK_ADJUSTMENT : audited_by
    PRODUCT ||--o{ STOCK_TRANSFER : relocated_by
```

### Table Definitions & Specifications

#### 1. `categories`
- `id` (UUID, PK)
- `name` (VARCHAR(128), Indexed)
- `code` (VARCHAR(64), Unique, Indexed)
- `description` (TEXT)
- `parent_id` (UUID, FK -> `categories.id` ON DELETE SET NULL)
- `is_active` (BOOLEAN, Default True)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 2. `brands`
- `id` (UUID, PK)
- `name` (VARCHAR(128), Indexed)
- `code` (VARCHAR(64), Unique, Indexed)
- `description` (TEXT)
- `is_active` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 3. `units`
- `id` (UUID, PK)
- `name` (VARCHAR(64))
- `short_code` (VARCHAR(16), Unique)
- `allow_decimal` (BOOLEAN, Default False)
- `is_active` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 4. `variant_attributes`
- `id` (UUID, PK)
- `name` (VARCHAR(64), Indexed)
- `values` (TEXT)
- `is_active` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 5. `warranties`
- `id` (UUID, PK)
- `name` (VARCHAR(128))
- `duration_months` (INT, Default 12)
- `terms_conditions` (TEXT)
- `is_active` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 6. `customers`
- `id` (UUID, PK)
- `store_id` (UUID, Indexed)
- `name` (VARCHAR(128), Indexed)
- `email` (VARCHAR(255), Indexed)
- `phone` (VARCHAR(32), Indexed)
- `address` (TEXT)
- `tax_id` (VARCHAR(64))
- `credit_limit` (NUMERIC(12, 2))
- `current_balance` (NUMERIC(12, 2))
- `is_active` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 7. `suppliers`
- `id` (UUID, PK)
- `store_id` (UUID, Indexed)
- `company_name` (VARCHAR(255), Indexed)
- `contact_name` (VARCHAR(128))
- `email` (VARCHAR(255), Indexed)
- `phone` (VARCHAR(32), Indexed)
- `address` (TEXT)
- `tax_id` (VARCHAR(64))
- `is_active` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 8. `products`
- `id` (UUID, PK)
- `store_id` (UUID, Indexed)
- `sku` (VARCHAR(64), Unique, Indexed)
- `barcode` (VARCHAR(128), Unique, Indexed)
- `name` (VARCHAR(255), Indexed)
- `description` (TEXT)
- `category_id` (UUID, FK -> `categories.id` ON DELETE SET NULL)
- `brand_id` (UUID, FK -> `brands.id` ON DELETE SET NULL)
- `unit_id` (UUID, FK -> `units.id` ON DELETE SET NULL)
- `warranty_id` (UUID, FK -> `warranties.id` ON DELETE SET NULL)
- `cost_price` (NUMERIC(12, 2))
- `selling_price` (NUMERIC(12, 2))
- `tax_rate` (NUMERIC(5, 2))
- `current_stock` (NUMERIC(12, 2))
- `low_stock_threshold` (NUMERIC(12, 2), Default 5.00)
- `is_active` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 9. `invoices`
- `id` (UUID, PK)
- `invoice_number` (VARCHAR(64), Unique, Indexed)
- `store_id` (UUID, Indexed)
- `customer_id` (UUID, FK -> `customers.id` ON DELETE SET NULL, Indexed)
- `subtotal` (NUMERIC(12, 2))
- `tax_amount` (NUMERIC(12, 2))
- `discount_amount` (NUMERIC(12, 2))
- `total_amount` (NUMERIC(12, 2))
- `amount_paid` (NUMERIC(12, 2))
- `amount_due` (NUMERIC(12, 2))
- `payment_status` (VARCHAR(32), Indexed: 'PAID', 'PARTIAL', 'DUE', 'REFUNDED')
- `payment_method` (VARCHAR(32): 'CASH', 'CARD', 'UPI', 'CREDIT', 'SPLIT')
- `invoice_type` (VARCHAR(32), Indexed: 'SALE', 'SALE_RETURN', 'PURCHASE', 'PURCHASE_RETURN')
- `notes` (TEXT)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 10. `invoice_items`
- `id` (UUID, PK)
- `invoice_id` (UUID, FK -> `invoices.id` ON DELETE CASCADE, Indexed)
- `product_id` (UUID, FK -> `products.id` ON DELETE RESTRICT, Indexed)
- `quantity` (NUMERIC(12, 2))
- `unit_cost_price` (NUMERIC(12, 2))
- `unit_selling_price` (NUMERIC(12, 2))
- `tax_rate` (NUMERIC(5, 2))
- `tax_amount` (NUMERIC(12, 2))
- `discount_amount` (NUMERIC(12, 2))
- `total_price` (NUMERIC(12, 2))
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 11. `payments`
- `id` (UUID, PK)
- `invoice_id` (UUID, FK -> `invoices.id` ON DELETE CASCADE, Indexed)
- `amount` (NUMERIC(12, 2))
- `payment_method` (VARCHAR(32))
- `transaction_reference` (VARCHAR(128))
- `notes` (TEXT)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 12. `stock_adjustments`
- `id` (UUID, PK)
- `store_id` (UUID, Indexed)
- `product_id` (UUID, FK -> `products.id` ON DELETE CASCADE, Indexed)
- `quantity_adjusted` (NUMERIC(12, 2))
- `reason` (VARCHAR(64), Indexed: 'DAMAGE', 'EXPIRY', 'DISCREPANCY', 'RETURN', 'AUDIT')
- `notes` (TEXT)
- `adjusted_by` (VARCHAR(128))
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 13. `stock_transfers`
- `id` (UUID, PK)
- `transfer_number` (VARCHAR(64), Unique, Indexed)
- `source_store_id` (UUID, Indexed)
- `destination_store_id` (UUID, Indexed)
- `product_id` (UUID, FK -> `products.id` ON DELETE CASCADE, Indexed)
- `quantity` (NUMERIC(12, 2))
- `status` (VARCHAR(32), Indexed: 'PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED')
- `transferred_by` (VARCHAR(128))
- `received_by` (VARCHAR(128))
- `transfer_date`, `received_date` (TIMESTAMPTZ)
- `notes` (TEXT)
- `created_at`, `updated_at` (TIMESTAMPTZ)

---

## 3. REST API Endpoint Reference

All routes are mounted under the `/api/v1` prefix.

### A. Dashboard & Financial Analytics (`/api/v1/dashboard`)

| Method | Endpoint | Description | Query Parameters | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/metrics` | 4 primary KPI card metrics (Sales, Purchases, Returns, Profit, Due) | `store_id` (UUID) | `DashboardKPIResponse` |
| `GET` | `/dashboard/sales-purchase` | Time-series chart comparing sales and purchases | `period` ('week', 'month', 'year'), `store_id` | `SalesPurchaseAnalyticsResponse` |
| `GET` | `/dashboard/overall-info` | High level catalog, CRM, and stock alert statistics | `store_id` | `OverallInfoResponse` |
| `GET` | `/dashboard/customer-overview` | Retention rates, active buyer count, and cohorts | `store_id` | `CustomerOverviewResponse` |

### B. Product Catalog & Inventory (`/api/v1/products`)

| Method | Endpoint | Description | Query / Body | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/products` | Paginated catalog list with search and category filters | `skip`, `limit`, `category_id`, `search` | `List[ProductRead]` |
| `POST` | `/products` | Create a new product record | `ProductCreate` (Body) | `ProductRead` (201 Created) |
| `GET` | `/products/low-stock` | Retrieve products where `current_stock <= threshold` | `store_id` | `List[ProductRead]` |
| `GET` | `/products/categories` | List taxonomy categories | None | `List[CategoryRead]` |
| `POST` | `/products/categories` | Create taxonomy category | `CategoryCreate` (Body) | `CategoryRead` (201 Created) |
| `GET` | `/products/{product_id}` | Retrieve single product by UUID | `product_id` (Path) | `ProductRead` |
| `PUT` | `/products/{product_id}` | Update product fields | `ProductUpdate` (Body) | `ProductRead` |

### C. Invoices & Point of Sale (`/api/v1/invoices`)

| Method | Endpoint | Description | Query / Body | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/invoices/checkout` | Process atomic POS checkout, deduct stock, create receipt | `InvoiceCreate` (Body) | `InvoiceRead` (201 Created) |
| `GET` | `/invoices` | List invoices with status, store, customer, and date filters | `skip`, `limit`, `store_id`, `payment_status` | `List[InvoiceRead]` |
| `GET` | `/invoices/{invoice_id}` | Get detailed invoice with line items and payments | `invoice_id` (Path) | `InvoiceRead` |

### D. Customers & CRM (`/api/v1/customers`)

| Method | Endpoint | Description | Query / Body | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/customers` | List registered customers with search | `skip`, `limit`, `store_id`, `search` | `List[CustomerRead]` |
| `POST` | `/customers` | Onboard a new customer | `CustomerCreate` (Body) | `CustomerRead` (201 Created) |
| `GET` | `/customers/{customer_id}` | Lookup customer details & credit balance | `customer_id` (Path) | `CustomerRead` |
| `PUT` | `/customers/{customer_id}` | Update customer profile | `CustomerUpdate` (Body) | `CustomerRead` |

### E. Stock Operations & Logistics (`/api/v1/stock`)

| Method | Endpoint | Description | Query / Body | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/stock/adjustments` | Record stock write-off, damage, or audit discrepancy | `StockAdjustmentCreate` (Body) | `StockAdjustmentRead` (201 Created) |
| `POST` | `/stock/transfers` | Initiate inter-branch inventory transfer manifest | `StockTransferCreate` (Body) | `StockTransferRead` (201 Created) |

---

## 4. Checkout Transaction Logic & Concurrency Control

When `POST /api/v1/invoices/checkout` executes, the backend adheres to strict ACID transaction boundaries:

1. **Row-Level Locking (`SELECT ... FOR UPDATE`):**
   Each requested catalog item is acquired with an exclusive row-level lock. This prevents race conditions where two cashiers attempt to sell the final inventory item concurrently.
2. **Stock Verification:**
   If `product.current_stock < item.quantity`, an immediate `400 Bad Request` is raised, rolling back the transaction before any state mutates.
3. **Atomic Stock Mutation:**
   Inventory is automatically deducted (`Product.current_stock -= item.quantity`).
4. **Calculations:**
   The service calculates line-item tax amounts using the product's tax rate, subtracts line-item discounts, aggregates subtotal and tax, applies invoice-level discounts, and computes remaining balance (`amount_due`).
5. **Customer Ledger Update:**
   If `amount_due > 0` and `customer_id` is supplied, `customer.current_balance` is incremented by `amount_due`.
6. **Payment Tender Recording:**
   If `amount_paid > 0`, a corresponding `Payment` record with a unique transaction reference (`TXN-...`) is persisted.

---

## 5. Alembic Migration & Execution Workflow

Database schema evolution is strictly versioned through Alembic across all operating systems.

> **Prerequisite (`greenlet`):** SQLAlchemy 2.0 asynchronous execution requires the `greenlet` C-extension (`pip install greenlet` or `pip install "sqlalchemy[asyncio]"`). Ensure this dependency is installed in your `.venv` before running migration commands.

### Applying Migrations

#### Windows (PowerShell / CMD)
```powershell
alembic upgrade head
```

#### Linux & macOS (Bash / Zsh)
```bash
alembic upgrade head
```

### Creating New Revisions
When updating or adding SQLAlchemy models in `app/models/`:

#### Windows (PowerShell / CMD)
```powershell
alembic revision --autogenerate -m "add loyalty points table"
```

#### Linux & macOS (Bash / Zsh)
```bash
alembic revision --autogenerate -m "add loyalty points table"
```

### Seeding Sample Catalog & Sales Data

#### Windows (PowerShell / CMD)
```powershell
python -m app.seed
```

#### Linux & macOS (Bash / Zsh)
```bash
python3 -m app.seed
```

### Running Development Server (Uvicorn)

#### Windows, Linux & macOS
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Alembic will automatically inspect `Base.metadata`, compare it against the live PostgreSQL database catalog, and output a new migration script into `alembic/versions/`.

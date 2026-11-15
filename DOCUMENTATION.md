# Retaillet Business Billing & POS System
## Comprehensive Architecture, Technical Specification & Engineering Manual

> **Product Name:** Retaillet Enterprise Billing, Inventory & POS Suite  
> **Version:** 1.0.0 (Release-Ready Architecture)  
> **Target Audience:** Engineering Leads, Senior Developers, System Architects, DevOps, Product Owners  
> **Print / PDF Compatibility:** Fully formatted for A4/Letter PDF generation with print breaks and high-contrast typography.

---

## Table of Contents
1. [Executive Summary & Product Vision](#1-executive-summary--product-vision)
2. [Technology Stack & Architectural Rationale](#2-technology-stack--architectural-rationale)
3. [System Architecture & Data Flow](#3-system-architecture--data-flow)
4. [Navigation Hierarchy & Module Breakdown](#4-navigation-hierarchy--module-breakdown)
5. [UI/UX Design Language & Visual Token Matrix](#5-uiux-design-language--visual-token-matrix)
6. [Core Metric Calculations & KPI Engine](#6-core-metric-calculations--kpi-engine)
7. [Responsive Design Specifications](#7-responsive-design-specifications)
8. [Database Schema & Entity-Relationship Design](#8-database-schema--entity-relationship-design)
9. [API Interface & Server Action Specifications](#9-api-interface--server-action-specifications)
10. [Security, Roles & Permission Model (RBAC)](#10-security-roles--permission-model-rbac)
11. [PDF Export & Document Generation Instructions](#11-pdf-export--document-generation-instructions)
12. [Backend Architecture & Implementation](#12-backend-architecture--implementation)

---

## 1. Executive Summary & Product Vision

**Retaillet** is an enterprise-grade cloud-native Business Billing, Point-of-Sale (POS), and Multi-Branch Inventory Management software designed for high-throughput retail stores, wholesalers, supermarkets, and chain businesses.

### Primary Business Objectives:
- **Instantaneous Checkout & Invoicing:** High-speed barcode/QR-driven POS checkout with split payments, tax compliance, and automated receipt generation.
- **Real-Time Stock & Inventory Auditing:** Automated replenishment alerts, low-stock threshold triggers, warranty tracking, and multi-warehouse transfers.
- **Financial Clarity & Margin Analytics:** Executive dashboard delivering real-time metrics on gross sales, returns, operational expenses, pending invoice receivables, and net profit margins.
- **Enterprise Multi-Tenancy & Store Switching:** Seamless toggling across multiple outlets (e.g., "Freshmart", "Downtown Flagship") from a single administrative panel.

---

## 2. Technology Stack & Architectural Rationale

| Layer | Chosen Technology | Version | Rationale & Tradeoffs |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.4+` | Industry standard for hybrid server/client rendering, streaming UI, instant page transitions, and Turbopack build optimization. |
| **Frontend Library** | React | `19.3+` | First-class React Server Components (RSC), streamlined form actions, enhanced concurrent rendering performance. |
| **Language** | TypeScript | `5.9+` | Strict static typing, type safety across API boundaries, robust refactoring, eliminates runtime type errors. |
| **Styling & Theme** | Tailwind CSS | `4.3+` | Next-gen zero-config CSS framework with lightning-fast `@import "tailwindcss"`, CSS variables, and zero runtime overhead. |
| **Iconography** | Lucide React | `1.73+` | Consistent 24x24 clean vector icons with scalable stroke width matching the modern retail dashboard standard. |
| **State Utilities** | clsx & tailwind-merge | Latest | Clean conditional class name composition without class collisions. |

---

## 3. System Architecture & Data Flow

```
                      +---------------------------------------+
                      |           Client Web Browser          |
                      |   (Desktop / Tablet / Mobile View)    |
                      +-------------------+-------------------+
                                          |
                                HTTP/HTTPS / WebSocket
                                          |
                      +-------------------v-------------------+
                      |         Next.js App Server            |
                      |  - App Router (RSC & Client Island)   |
                      |  - Route Handlers & Server Actions    |
                      +-------------------+-------------------+
                                          |
                        +-----------------+-----------------+
                        |                                   |
              +---------v---------+               +---------v---------+
              | Database / Storage|               | External Services |
              |  - Products       |               |  - Payment POS    |
              |  - Orders & Bills |               |  - Barcode Scanners|
              |  - Customers/Supp.|               |  - Thermal Receipt|
              +-------------------+               +-------------------+
```

### Data Flow Pipeline:
1. **Request Intake:** Client navigates to dashboard route; server components stream initial HTML layout and shell.
2. **Client Hydration:** Interactive islands (charts, store switcher, POS modal, command palette) hydrate seamlessly.
3. **Optimistic Updates:** Cart modifications in POS and inventory adjustments execute optimistically on the client with background validation.

---

## 4. Navigation Hierarchy & Module Breakdown

The Retaillet navigation panel is grouped into clean functional operational domains:

### A. Main
- **Dashboard:** Real-time KPI summaries, dynamic revenue/purchase charts, stock alert banners, customer retention graphs.
- **Super Admin:** Multi-store tenant controls, license management, staff authorization matrices.

### B. Inventory Management
- **Products:** Complete catalog list with SKU, barcode, stock quantity, cost price, and selling price (creation centralized via top '+ Add New' button).
- **Expired Products:** Real-time audit of perishable or expiring lots with disposal logging.
- **Low Stocks:** Filtered list of products whose on-hand quantity has dipped beneath reorder thresholds.
- **Category & Sub Category:** Hierarchical taxonomy tree for product grouping and POS speed-dial grids.
- **Brands:** Manufacturer and brand indexing for wholesale filtering.
- **Units:** Measurement units (Pieces, Kilograms, Liters, Boxes, Cartons).
- **Variant Attributes:** Dimensions, colors, sizes, storage capacities (e.g., iPhone 15 128GB vs 256GB).
- **Warranties:** Serialized warranty tracking and claim histories.
- **Print Barcode & Print QR Code:** Batch label generator for thermal barcode printers (Zebra, TSC).

### C. Stock Operations
- **Manage Stock:** Multi-warehouse inventory adjustments and lot inspections.
- **Stock Adjustment:** Damage, loss, and discrepancy auditing with audit-trail reasons.
- **Stock Transfer:** Inter-branch logistics manifest creation and receiving confirmation.

### D. Billing & Point of Sale (POS)
- **POS Terminal:** Touch-optimized, high-speed cashier register with barcode input, tender options, and receipt print.
- **Sales Invoices:** Searchable historical ledger of B2B/B2C invoices, overdue balances, and payments.
- **Sales Returns:** RMA processing with restocking and customer credit issuance.

---

## 5. UI/UX Design Language & Visual Token Matrix

The visual identity reflects a modern, warm, high-contrast enterprise design:

### Color System
- **Brand Orange (`#F97316` / `#EA580C`):** Used for primary calls-to-action, active sidebar pills, Sales metric card, and high-priority alerts.
- **Dark Slate Navy (`#1E293B` / `#0F172A`):** Used for the POS action button, header icons, and the Sales Return card.
- **Teal Emerald (`#0D9488` / `#059669`):** Used for Purchase statistics and positive growth trends.
- **Royal Cobalt (`#2563EB` / `#1D4ED8`):** Used for Purchase Return statistics and customer metrics.
- **Background Slate (`#F8FAFC`):** Soft, low-strain neutral canvas.
- **Card Surfaces (`#FFFFFF`):** High-elevation clean cards with subtle `border border-slate-200/80` and `rounded-2xl`.

---

## 6. Core Metric Calculations & KPI Engine

### Financial Formulae
1. **Net Sales:**
   $$\text{Net Sales} = \text{Total Sales} - \text{Total Sales Returns}$$
2. **Net Purchases:**
   $$\text{Net Purchases} = \text{Total Purchases} - \text{Total Purchase Returns}$$
3. **Gross Profit:**
   $$\text{Gross Profit} = \text{Net Sales} - \text{Cost of Goods Sold (COGS)}$$
4. **Net Operating Profit:**
   $$\text{Net Operating Profit} = \text{Gross Profit} - \text{Total Operational Expenses}$$
5. **Invoice Receivable Ratio:**
   $$\text{Receivable Ratio} = \frac{\text{Total Invoice Due}}{\text{Net Sales}} \times 100\%$$

---

## 7. Responsive Design Specifications

| Breakpoint | Screen Width | Sidebar State | KPI Card Grid | Chart Layout |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile (xs - sm)** | `< 768px` | Hidden; Slide-in Drawer via Hamburger | 1 column stacked (`grid-cols-1`) | Stacked vertically |
| **Tablet (md)** | `768px - 1023px` | Collapsible mini-bar / overlay | 2 columns (`grid-cols-2`) | Stacked vertically |
| **Desktop (lg - xl)** | `1024px - 1439px` | Fixed 260px expanded | 4 columns (`grid-cols-4`) | 2-column analytics split (2:1 ratio) |
| **Ultra-Wide (2xl)** | `>= 1440px` | Fixed 280px expanded | 4 columns (`grid-cols-4`) | 2-column analytics split with max container |

---

## 8. Database Schema & Entity-Relationship Design

```sql
-- 1. Product Catalog Table
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL,
    sku VARCHAR(64) UNIQUE NOT NULL,
    barcode VARCHAR(128) UNIQUE,
    name VARCHAR(255) NOT NULL,
    category_id UUID REFERENCES categories(id),
    brand_id UUID REFERENCES brands(id),
    unit_id UUID REFERENCES units(id),
    cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    current_stock INT NOT NULL DEFAULT 0,
    low_stock_threshold INT NOT NULL DEFAULT 5,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Invoices & Sales Table
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(64) UNIQUE NOT NULL,
    store_id UUID NOT NULL,
    customer_id UUID REFERENCES customers(id),
    subtotal NUMERIC(12, 2) NOT NULL,
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(12, 2) DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL,
    amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    amount_due NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(32) NOT NULL, -- 'PAID', 'PARTIAL', 'DUE'
    payment_method VARCHAR(32) NOT NULL, -- 'CASH', 'CARD', 'UPI', 'CREDIT'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Stock Audit & Adjustment Table
CREATE TABLE stock_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id),
    quantity_adjusted INT NOT NULL,
    reason VARCHAR(64) NOT NULL, -- 'DAMAGE', 'EXPIRY', 'DISCREPANCY', 'RETURN'
    notes TEXT,
    adjusted_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## 9. API Interface & Server Action Specifications

### RESTful / Route Handler Matrix:
- `GET /api/v1/dashboard/metrics`: Returns consolidated sales, purchases, returns, profit, and customer retention stats.
- `GET /api/v1/inventory/low-stock`: Queries all items where `current_stock <= low_stock_threshold`.
- `POST /api/v1/pos/checkout`: Atomically validates cart items, reserves stock, creates invoice record, and prints receipt payload.
- `POST /api/v1/stock/transfer`: Authorizes and creates a warehouse transfer manifest.

---

## 10. Security, Roles & Permission Model (RBAC)

1. **Super Admin:** Unrestricted access across all company stores, database backups, audit logs, and fiscal configuration.
2. **Store Manager:** Store-specific catalog CRUD, stock adjustments, purchase order authorizations, sales reporting.
3. **Cashier / POS Operator:** Restricted strictly to POS checkout, customer lookup, receipt printing, and end-of-day register closure.

---

## 11. PDF Export & Document Generation Instructions

To export this documentation as a formatted PDF for corporate distribution:

### Method A: Browser One-Click Print
1. Open this documentation in any browser (via HTML view or Markdown preview).
2. Press `Ctrl + P` (or `Cmd + P` on macOS).
3. Set **Destination** to "Save as PDF".
4. Enable **Background graphics** under More settings.
5. Set paper size to **A4** with default margins.

### Method B: Headless Chromium Command

#### Windows (PowerShell)
```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" `
  --headless `
  --disable-gpu `
  --print-to-pdf="Retaillet_System_Documentation.pdf" `
  "DOCUMENTATION.html"
```

#### Linux (Bash)
```bash
google-chrome --headless --disable-gpu --print-to-pdf=Retaillet_System_Documentation.pdf DOCUMENTATION.html
# Or with Chromium:
chromium-browser --headless --disable-gpu --print-to-pdf=Retaillet_System_Documentation.pdf DOCUMENTATION.html
```

#### macOS (Zsh)
```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --headless \
  --disable-gpu \
  --print-to-pdf="Retaillet_System_Documentation.pdf" \
  DOCUMENTATION.html
```

---

## 12. Backend Architecture & Implementation

### 12.1 Overview & Technical Rationale
The Retaillet backend service is constructed using **Python 3.10+**, **FastAPI**, **PostgreSQL 14+**, and **SQLAlchemy 2.0 (Async)**. This delivers asynchronous high-throughput request handling, instantaneous sub-millisecond route dispatching, and strict type safety across all database boundaries.

| Component | Technology | Rationale |
| :--- | :--- | :--- |
| **Web Layer** | FastAPI 0.115+ | High performance asynchronous ASGI web framework with automatic OpenAPI/Swagger generation. |
| **ASGI Server** | Uvicorn (Standard) | Lightning-fast ASGI web server with uvloop and httptools. |
| **Async ORM** | SQLAlchemy 2.0 (Async) | Industry-standard ORM with modern `Mapped` typing, query optimization, and async connection pooling. |
| **PostgreSQL Driver**| asyncpg 0.29+ | Highest performance async PostgreSQL binary driver for Python. |
| **Migrations** | Alembic 1.13+ | Schema revision tracking with asynchronous execution support (`run_sync`). |
| **Validation & DTO** | Pydantic v2 | Rust-accelerated schema validation and serialization. |

### 12.2 Layered Directory Layout (`backend/`)
```
backend/
├── alembic.ini                   # Alembic environment configuration
├── requirements.txt              # Production Python package manifest
├── .env.example                  # Environment template
├── BACKEND_DOCUMENTATION.md      # Detailed backend architecture guide
├── README.md                     # Quickstart guide
├── alembic/                      # Database migrations
│   ├── env.py                    # Async migration runner with SQLAlchemy 2.0 Base
│   ├── script.py.mako            # Migration template
│   └── versions/                 # Version migration scripts
│       └── 0001_initial_schema.py
└── app/
    ├── main.py                   # FastAPI application initialization & CORS
    ├── core/                     # Settings and async database engine
    │   ├── config.py             # Pydantic Settings
    │   └── database.py           # AsyncSessionLocal & get_db dependency
    ├── models/                   # SQLAlchemy 2.0 mapped models
    │   ├── base.py               # TimestampMixin, UUIDMixin
    │   ├── product.py            # Product, Category, Brand, Unit, Variant, Warranty
    │   ├── customer.py           # Customer entity
    │   ├── supplier.py           # Supplier entity
    │   ├── billing.py            # Invoice, InvoiceItem, Payment
    │   └── stock.py              # StockAdjustment, StockTransfer
    ├── schemas/                  # Pydantic v2 schemas
    │   ├── product.py
    │   ├── billing.py
    │   ├── customer.py
    │   ├── stock.py
    │   └── dashboard.py
    ├── services/                 # Core domain business logic
    │   ├── dashboard_service.py  # KPI aggregation & financial analytics
    │   ├── billing_service.py    # POS checkout & invoice transactions
    │   └── inventory_service.py  # Stock audits & transfers
    └── api/v1/                   # REST API routes
        ├── api_router.py         # Route aggregator
        └── endpoints/
            ├── dashboard.py
            ├── products.py
            ├── invoices.py
            ├── customers.py
            └── stock.py
```

### 12.3 Core Entity Data Models & Mixins
All database entities inherit from `app.models.base.Base` and leverage shared mixins:
- **`UUIDMixin`**: Automatically assigns a standard UUID v4 primary key indexed for lightning-fast lookups.
- **`TimestampMixin`**: Provides timezone-aware audit timestamps (`created_at`, `updated_at`) with database-level server defaults.

The 13 relational tables defined in `0001_initial_schema.py` include:
1. `categories`: Hierarchical category tree with self-referencing `parent_id`.
2. `brands`: Manufacturer and vendor brands.
3. `units`: Units of measurement (pieces, kilograms, boxes) with decimal support flags.
4. `variant_attributes`: SKU variations (color, storage capacity, size).
5. `warranties`: Warranty terms, coverage duration, and policies.
6. `customers`: CRM entity with credit limit and balance tracking (with RFC email validation via `email-validator` and graceful fallback).
7. `suppliers`: Vendor details with tax identification and contact metadata.
8. `products`: Comprehensive catalog item with cost price, selling price, tax rate, and stock thresholds.
9. `invoices`: Sales, returns, and purchase transaction ledger.
10. `invoice_items`: Granular invoice line items with unit costs, selling prices, discounts, and taxes.
11. `payments`: Payment receipts and tenders (Cash, Card, UPI, Credit) tied to invoices.
12. `stock_adjustments`: Loss prevention, damage, expiry, and manual count audits.
13. `stock_transfers`: Multi-warehouse inter-branch transfer tracking manifests.

### 12.4 Concurrency & Checkout Transaction Pipeline
To prevent overselling and race conditions across simultaneous cashier terminals:
1. **Pessimistic Row Locking:** `select(Product).where(...).with_for_update()` locks product rows during checkout.
2. **Atomic Inventory Deduction:** Stock levels are decremented in the same transaction block as invoice creation.
3. **Transaction Rollback:** If any item fails validation or stock is insufficient, the entire operation rolls back with zero partial writes.
4. **Customer Credit Management:** Automatically records outstanding balance on the customer account for partial or credit checkouts.

### 12.5 API Endpoints Summary (`/api/v1`)
- **Dashboard (`/dashboard`):** Real-time KPI summaries (`/metrics`), sales vs. purchases monthly series (`/sales-purchase`), catalog totals (`/overall-info`), and customer cohort retention (`/customer-overview`).
- **Products (`/products`):** Full CRUD catalog endpoints, low-stock threshold queries (`/low-stock`), and category taxonomy endpoints.
- **Invoices (`/invoices`):** Atomic checkout processing (`/checkout`), invoice listing with status/customer filters, and single invoice details.
- **Customers (`/customers`):** Customer creation, listing, search, and profile updates.
- **Stock (`/stock`):** Inventory discrepancy logging (`/adjustments`) and store-to-store transfer manifests (`/transfers`).

### 12.6 Frontend Connection & Typed API Client (`src/lib/api.ts`)
The Next.js React 19 frontend is connected to the FastAPI backend through a typed API client:
- **Environment Configuration (`.env.local`):** `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1`.
- **Healthcheck & Status Indicator:** The frontend continuously monitors API connectivity via `/health`. A live indicator pill displays "FastAPI Live" with a pulsating indicator or falls back to "Local Standalone" with zero breaking errors.
- **Dynamic POS Integration:** `QuickPosModal` queries live catalog products from `/api/v1/products` and executes real checkouts against `/api/v1/invoices/checkout`.
- **Reactive Dashboard Updates:** POS checkouts notify the parent dashboard to trigger an instant re-fetch of KPIs, financial charts, and inventory thresholds.

### 12.7 Cross-Platform Backend Execution Matrix

| Step | Windows (PowerShell / CMD) | Linux (Bash) | macOS (Zsh) |
| :--- | :--- | :--- | :--- |
| **Virtual Env** | `python -m venv .venv` | `python3 -m venv .venv` | `python3 -m venv .venv` |
| **Activate** | `.\.venv\Scripts\Activate.ps1` | `source .venv/bin/activate` | `source .venv/bin/activate` |
| **Dependencies** | `pip install greenlet && pip install -r requirements.txt` | `pip install greenlet && pip install -r requirements.txt` | `pip install greenlet && pip install -r requirements.txt` |
| **Env Setup** | `Copy-Item .env.example .env` | `cp .env.example .env` | `cp .env.example .env` |
| **Migrations** | `alembic upgrade head` | `alembic upgrade head` | `alembic upgrade head` |
| **Seed Data** | `python -m app.seed` | `python3 -m app.seed` | `python3 -m app.seed` |
| **Run Server** | `uvicorn app.main:app --reload` | `uvicorn app.main:app --reload` | `uvicorn app.main:app --reload` |
| **Kill Port** | `Get-Process ... \| Stop-Process` | `lsof -ti:8000 \| xargs kill -9`| `lsof -ti:8000 \| xargs kill -9`|

### 12.8 PostgreSQL Installation & Multi-Tenant Database Setup Strategies
For comprehensive database administration, credentials configuration, and multi-platform installation guides, refer to [POSTGRESQL_SETUP_GUIDE.md](file:///C:/Users/suhan/Documents/retaillet-billing/POSTGRESQL_SETUP_GUIDE.md).

Retaillet natively supports two deployment topologies:
1. **Strategy A (Shared Superuser):** Utilizes `postgres` superuser credentials for rapid solo development.
2. **Strategy B (Dedicated Isolated Role):** Generates a sandboxed `retaillet_user` and `retaillet_db` instance with zero access to other databases or projects on the same host, ideal for shared development environments.

---

*Retaillet System Architecture Documentation - Engineered for Enterprise Scale.*



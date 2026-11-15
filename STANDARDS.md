# Retaillet Engineering & UI Design Standards

> **Document Version:** 1.2.0  
> **Last Updated:** November 2026  
> **Status:** Active & Enforced  
> **Scope:** Entire Retaillet Billing, POS, Inventory Management Application & FastAPI Backend Service  

---

## 1. Core Principles & Philosophy

1. **Production-Grade Reliability:** Every component, service, and utility must be built with zero tolerance for runtime exceptions. Every asynchronous action must have error, loading, and success states.
2. **Pixel-Perfect Trending UI:** The visual aesthetic must adhere strictly to the Retaillet modern enterprise design system: clean whitespace, subtle borders (`slate-200` / `slate-100`), vibrant brand accents (`#F97316` primary orange), high-contrast readability, and micro-interactions.
3. **Full Responsiveness:** Every view must seamlessly adapt across three primary viewport tiers:
   - **Mobile** (`< 768px`): Drawer sidebar, single/double column grids, horizontal scroll for dense data.
   - **Tablet** (`768px - 1024px`): Collapsible sidebar, balanced 2-column KPI cards, stacked responsive charts.
   - **Desktop / Ultra-Wide** (`> 1024px`): Full sidebar navigation, 4-column KPI cards, multi-column dashboard layout.
4. **Self-Documenting Code:** Code must be accompanied by comprehensive JSDoc/TSDoc headers and inline explanatory notes clarifying business domain logic.

---

## 2. Dynamic Rule Extension Protocol (Rule #5)

When a developer or stakeholder specifies a new engineering or design rule:
1. **Immediate Document Update:** Append the new rule under the appropriate section in this `STANDARDS.md` file.
2. **Semantic Version Increment:** Bump the minor version number of this document (e.g., `1.0.0` -> `1.1.0`).
3. **Retroactive Application:** Audit existing components and refactor them to conform to the new standard.
4. **Cross-Reference in Pull Requests:** Any new page or component implementation must cite the specific standard rule numbers it implements.

---

## 3. Directory & File Structure Conventions

All code must follow the Next.js App Router paradigm under `src/`:

```
src/
├── app/                      # Next.js App Router pages and route handlers
│   ├── page.tsx              # Main dashboard view
│   ├── layout.tsx            # Root HTML layout & system fonts
│   ├── globals.css           # Global CSS variables & Tailwind 4 imports
│   ├── inventory/            # Inventory sub-routes (products, categories, stock)
│   ├── pos/                  # POS terminal route
│   └── sales/                # Sales & Invoices sub-routes
├── components/               # Modular UI components
│   ├── ui/                   # Reusable atomic UI (buttons, badges, inputs, modals)
│   ├── layout/               # Sidebar, Header, MobileNav, StoreSwitcher
│   ├── dashboard/            # Dashboard-specific metric cards, charts, alerts
│   └── pos/                  # Point-of-Sale terminal modal and cart elements
├── types/                    # TypeScript interfaces, types, and schemas
│   ├── dashboard.ts          # Metrics, charts, low stock alerts, navigation types
│   ├── billing.ts            # Sales, invoices, payments, tax models
│   └── inventory.ts          # Products, categories, brands, stock levels
├── data/                     # Mock data & initial application state
│   └── mock-dashboard.ts     # Initial demo data matching UI specs
└── lib/                      # Pure utilities, formatters, and helpers
    ├── utils.ts              # Tailwind clsx + twMerge utility
    ├── formatters.ts         # Currency ($), percentage, and date formatters
    └── constants.ts          # Color tokens, breakpoints, system defaults
```

---

## 4. Component Structure & Commenting Standards

Every component file MUST follow this exact anatomy and commenting style:

```tsx
/**
 * @fileoverview [Component Name] - [Brief purpose and business role]
 * @module components/[subfolder]/[ComponentName]
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.1 (STANDARDS.md)
 * - Fully responsive across mobile (<768px), tablet (768-1024px), desktop (>1024px)
 * - Accessibility: Includes proper aria-labels and keyboard navigation
 *
 * @author Senior Development Team
 */

"use client"; // Include only when using hooks, events, or client-side interactivity

import React, { useState } from "react";
// 1. External dependencies
// 2. Internal components
// 3. Types and interfaces
// 4. Utility functions

/**
 * Props definition for ComponentName
 */
export interface ComponentNameProps {
  /** Descriptive comment for prop */
  title: string;
  /** Optional callback with typing */
  onAction?: (id: string) => void;
}

/**
 * ComponentName description
 * Detailed explanation of UI behavior, state management, and edge cases.
 */
export function ComponentName({ title, onAction }: ComponentNameProps) {
  // --- 1. State Hooks ---
  
  // --- 2. Derived State & Computations ---
  
  // --- 3. Event Handlers ---
  
  // --- 4. Render JSX ---
  return (
    <div className="...">
      {/* Structural inline comments explaining layout decisions */}
    </div>
  );
}
```

---

## 5. Visual Design System & Color Palette

The Retaillet design language uses specific color palettes:

| Token Name | Hex Code | Tailwind Utility | Usage |
| :--- | :--- | :--- | :--- |
| **Brand Primary (Orange)** | `#F97316` / `#EA580C` | `bg-orange-500`, `text-orange-500` | Primary CTA (`+ Add New`), active menu pill, sales cards |
| **Navy Accent (Dark)** | `#1E293B` / `#0F172A` | `bg-slate-900`, `bg-[#1E293B]` | POS button, Sales Return card, dark accents |
| **Emerald Accent (Purchase)**| `#0D9488` / `#059669` | `bg-emerald-600`, `bg-[#0D9488]` | Total Purchase card, positive growth trends |
| **Royal Blue (Returns)** | `#2563EB` / `#1D4ED8` | `bg-blue-600`, `bg-[#2563EB]` | Total Purchase Return card, customer count badges |
| **Background (Canvas)** | `#F8FAFC` / `#FFFFFF` | `bg-slate-50`, `bg-white` | Main page canvas and card surfaces |
| **Borders & Dividers** | `#E2E8F0` / `#F1F5F9` | `border-slate-200`, `border-slate-100` | Card borders, table dividers, subtle separators |
| **Muted Text** | `#64748B` / `#94A3B8` | `text-slate-500`, `text-slate-400` | Subtitles, timestamps, table column headers |
| **Alert Peach** | `#FFF7ED` / `#FFEDD5` | `bg-orange-50`, `border-orange-200` | Stock alert banners, low-inventory notifications |

### Typography
- **Headings:** Font weight `font-bold` or `font-semibold`, tracking `tracking-tight`.
- **Numbers & Metrics:** High-contrast, tabular numerals (`font-bold text-2xl` to `text-3xl`).
- **Currency Format:** Always formatted via `formatCurrency(val)` (e.g., `$48,988,078`).

---

## 6. Responsive Design Rules

1. **Mobile First Breakpoints:**
   - Use standard Tailwind breakpoints: `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`.
2. **Navigation Drawer on Mobile:**
   - The desktop sidebar must collapse into a mobile drawer activated by a hamburger menu (`< 1024px`).
   - Tapping backdrop or selecting a leaf route closes the drawer.
3. **Grid Scaling:**
   - 4-column KPI cards: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`.
   - Analytics row: `grid grid-cols-1 lg:grid-cols-3 gap-6` (2 columns for chart, 1 for summary).
4. **Touch Targets:**
   - Interactive buttons and links must have a minimum tap area of `44px x 44px` on mobile viewports.

---

## 7. State Management & Data Flow Standards

1. **Single Source of Truth:** Keep domain data (products, sales, customers) separated into typed mock or API stores.
2. **Predictable Mutators:** Never mutate state objects directly. Use immutable spreads or reducers.
3. **Form Handling:** Controlled inputs with immediate validation and clear error helper messages.
4. **Keyboard Accessibility:** Global shortcuts (such as `⌘K` / `Ctrl+K` for global search) must be accessible from anywhere in the app.

---

## 8. PDF Export & Print Standards

1. All documentation and printable invoice/report pages must include `@media print` rules.
2. Background graphics, borders, and colors must be preserved using `-webkit-print-color-adjust: exact; print-color-adjust: exact;`.
3. Page breaks must be strategically placed using `break-after-page` or `.page-break` to prevent severed cards or charts.

---

## 9. Navigation & Action Hierarchy Rule (New in v1.1.0)

1. **No Standalone "Create" / "Add" Pages in the Left Sidebar:**  
   - All creation actions (`Create Product`, `Add Customer`, `Add Supplier`, `New Invoice`) MUST NOT be standalone menu items in the left sidebar navigation.
   - The left sidebar is strictly dedicated to operational catalogs, dashboards, reports, and auditing views.
2. **Centralized Action Triggers:**
   - Object creation must be initiated exclusively via:
     - The prominent **`+ Add New`** button in the top action bar.
     - The global command palette (`⌘K` / `Ctrl+K`).
     - Contextual in-page buttons (e.g., `+ New Product` located inside the `/inventory/products` list table header).

---

## 10. Python & FastAPI Backend Standards (New in v1.2.0)

All backend development inside `backend/` must strictly adhere to the following architectural, coding, and concurrency standards:

### 10.1 Architecture & Separation of Concerns
1. **Four-Layer Architectural Hierarchy:**
   - **Endpoint Routers (`app/api/v1/endpoints/`):** Exclusively handle HTTP parsing, status codes, query parameters, path validation, and dependency injection. No direct database or financial math in routers.
   - **Service Layer (`app/services/`):** Contains pure domain business logic, financial aggregation, atomic transaction boundaries, stock calculations, and inventory checks.
   - **Database Models (`app/models/`):** Modern SQLAlchemy 2.0 mapped models utilizing `Mapped[...]`, `mapped_column(...)`, and explicit `relationship(...)` mappings with cascading and delete rules.
   - **Schemas & DTOs (`app/schemas/`):** Strict Pydantic v2 schemas for request validation, field constraints (`ge=0`, `max_length`), and response serialization with `ConfigDict(from_attributes=True)`.

### 10.2 Mandatory Docstrings & Typing
1. **Module Docstrings:** Every Python file (`.py`) MUST begin with a descriptive top-level docstring explaining its architectural responsibility and domain context.
2. **Function & Class Docstrings:** Every class, endpoint handler, and service method must include docstrings documenting parameters, return values, and business edge cases.
3. **Strict Type Annotations:** Function signatures must specify explicit type hints for all parameters and return types (e.g., `async def get_kpis(db: AsyncSession, store_id: Optional[uuid.UUID] = None) -> DashboardKPIResponse:`).

### 10.3 Concurrency, Database Sessions & Transaction Safety
1. **Asynchronous Non-Blocking I/O:** All database communication must be asynchronous via `create_async_engine`, `asyncpg`, and `AsyncSession`.
2. **Dependency Injection via `get_db`:** Database sessions must be injected using FastAPI's `Depends(get_db)`. Sessions automatically commit upon successful execution and rollback on exceptions.
3. **Pessimistic Row-Level Locking:** During POS checkout and stock mutations, items must be queried using `.with_for_update()` to guarantee inventory reservation safety and eliminate race conditions across multiple concurrent cashiers.

### 10.4 Alembic Database Migration Discipline
1. **Zero Manual Schema Drift:** Direct manual DDL changes (`ALTER TABLE`, `CREATE TABLE`) against production or staging databases are strictly forbidden.
2. **Versioned Revisions:** Every database modification must be checked into git under `alembic/versions/` with symmetric `upgrade()` and `downgrade()` routines.
3. **Async Migration Runner:** Alembic's `env.py` must use SQLAlchemy 2.0 `async_engine_from_config` to maintain consistency with the application runtime.

### 10.5 Cross-Platform OS Compatibility Standard
1. **Triple-Platform Parity:** Every setup document (`README.md`, `COMMANDS.md`, `RUNNING_BACKEND.md`) must provide functional commands for:
   - **Windows:** PowerShell syntax (with script execution policy notes) and Command Prompt fallbacks.
   - **Linux:** Bash syntax with package management examples (`apt`, `dnf`, `systemctl`).
   - **macOS:** Zsh syntax with Homebrew (`brew`) and Apple Silicon compatibility.
2. **Path Separator Resiliency:** Code and configuration must use standard Python `pathlib.Path` or POSIX forward slashes to prevent Windows/Unix directory path breaks.

### 10.6 Critical C-Extensions & Validation Dependencies
1. **`greenlet` Concurrency:** SQLAlchemy 2.0 asynchronous execution (`sqlalchemy.ext.asyncio`) requires the `greenlet` C-extension for cooperative concurrency across asyncpg event loops. Must be explicitly specified in `requirements.txt`.
2. **`email-validator` & Pydantic Extras:** Pydantic models utilizing `EmailStr` require `email-validator` (`pydantic[email]`). All email schemas must implement a graceful fallback to `str` to avoid runtime import failures when optional extras are installing.

---

*End of Standards Document. All new pages and backend services created must conform to these rules.*

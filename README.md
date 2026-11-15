# Retaillet — Enterprise Business Billing, POS & Multi-Branch Inventory Suite

> **Full-Stack Architecture:** Next.js 16 (App Router) + React 19 + Tailwind CSS + Python 3.10+ FastAPI + PostgreSQL 14+ SQLAlchemy 2.0 (Async) + Alembic  
> **Platforms Supported:** Windows 10/11, Linux (Ubuntu/Debian/Fedora), macOS (Apple Silicon & Intel)

Retaillet is a high-performance, cloud-native Point of Sale (POS) and inventory ERP system featuring real-time financial margin analytics, sub-millisecond barcode checkout, automated low-stock replenishment alerts, multi-warehouse inter-branch transfers, and multi-tenant store switching.

---

## Architecture Topology

```
+--------------------------------------------------------------------------+
| Next.js Frontend (Port 3000)                                             |
|  - React 19 Server & Client Islands                                      |
|  - Real-time POS Terminal Modal & Barcode Scanner                        |
|  - Executive KPI Cards & Interactive Sales vs Purchase Analytics Charts  |
+------------------------------------+-------------------------------------+
                                     | REST API (HTTP/JSON)
+------------------------------------v-------------------------------------+
| FastAPI Backend Engine (Port 8000)                                       |
|  - Layered Architecture: Routers -> Domain Services -> ORM Models        |
|  - Atomic POS Checkout with Pessimistic Row Locking (with_for_update)    |
|  - Automatic OpenAPI / Swagger Documentation (/docs)                     |
+------------------------------------+-------------------------------------+
                                     | asyncpg TCP
+------------------------------------v-------------------------------------+
| PostgreSQL Database (Port 5432)                                          |
|  - 13 Relational Tables with Alembic Revision Tracking                   |
+--------------------------------------------------------------------------+
```

---

## Quickstart: Running Both Services (All Platforms)

### 1. Start the Backend API (FastAPI)

#### Windows (PowerShell)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install greenlet email-validator
pip install -r requirements.txt
Copy-Item .env.example .env
alembic upgrade head
python -m app.seed
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### Linux (Ubuntu / Debian / Fedora)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install greenlet email-validator
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python3 -m app.seed
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### macOS (Apple Silicon & Intel)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install greenlet email-validator
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python3 -m app.seed
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend endpoints are now live at:
- **Interactive Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Health Check Probe:** [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

---

### 2. Start the Frontend (Next.js)

Open a **second terminal window** in the project root:

#### Windows (PowerShell / CMD)
```powershell
cd "C:\Users\suhan\Documents\retaillet-billing"
npm install
npm run dev
```

#### Linux & macOS (Bash / Zsh)
```bash
cd retaillet-billing
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your web browser. Observe the pulsating **`FastAPI Live`** indicator confirming live full-stack connectivity!

---

## Detailed Documentation Directory

| Document | Purpose |
| :--- | :--- |
| **[RUNNING_BACKEND.md](RUNNING_BACKEND.md)** | Dedicated cross-platform setup guide (Windows, Linux, macOS) with Docker instructions and troubleshooting. |
| **[COMMANDS.md](COMMANDS.md)** | Complete CLI reference of all build, test, migration, and development commands for all 3 OS platforms. |
| **[STANDARDS.md](STANDARDS.md)** | UI/UX design tokens, React 19 conventions, and Python FastAPI backend engineering standards (v1.2.0). |
| **[DOCUMENTATION.md](DOCUMENTATION.md)** | Complete 12-chapter technical manual, financial formulas, schema ERD, and API contract matrix. |
| **[backend/BACKEND_DOCUMENTATION.md](backend/BACKEND_DOCUMENTATION.md)** | Deep-dive backend specification with database schema and transaction concurrency controls. |

---

## Production Build & Static Export

#### Windows
```powershell
# Type checking
npx tsc --noEmit

# Production bundle build
npm run build

# Start production server
npm run start
```

#### Linux & macOS
```bash
# Type checking
npx tsc --noEmit

# Production bundle build
npm run build

# Start production server
npm run start
```

---

*Retaillet Enterprise Business Suite — Built for scale, security, and instantaneous checkout performance.*

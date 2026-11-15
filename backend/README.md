# Retaillet Enterprise Backend API

> **Technology Stack:** Python 3.10+, FastAPI, PostgreSQL, SQLAlchemy 2.0 (Async), asyncpg, Alembic, Pydantic v2.  
> **Supported Operating Systems:** Windows 10/11, Linux (Ubuntu/Debian/Fedora), macOS (Apple Silicon & Intel)

This directory contains the self-contained backend service powering Retaillet's Point of Sale (POS), Inventory Control, and Executive Financial Analytics.

---

## 1. Quickstart Guide (All Platforms)

### Step 1: Open Terminal in `backend/`

#### Windows (PowerShell)
```powershell
cd "C:\Users\suhan\Documents\retaillet-billing\backend"
```

#### Linux & macOS (Bash / Zsh)
```bash
cd ./backend
```

---

### Step 2: Create & Activate Virtual Environment

#### Windows (PowerShell)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

#### Windows (Command Prompt)
```cmd
python -m venv .venv
.venv\Scripts\activate.bat
```

#### Linux & macOS (Bash / Zsh)
```bash
python3 -m venv .venv
source .venv/bin/activate
```

---

### Step 3: Install Dependencies

> **Note:** `greenlet` and `email-validator` are required by SQLAlchemy 2.0 (`sqlalchemy[asyncio]`) and Pydantic (`pydantic[email]`).

#### Windows
```powershell
python -m pip install --upgrade pip
pip install greenlet email-validator
pip install -r requirements.txt
```

#### Linux & macOS
```bash
python3 -m pip install --upgrade pip
pip install greenlet email-validator
pip install -r requirements.txt
```

---

### Step 4: Configure Environment Variables (.env)

#### Windows (PowerShell)
```powershell
Copy-Item .env.example .env
```

#### Windows (Command Prompt)
```cmd
copy .env.example .env
```

#### Linux & macOS (Bash / Zsh)
```bash
cp .env.example .env
```

*Ensure PostgreSQL has the `retaillet_db` database created.*

---

### Step 5: Run Database Migrations (Alembic)

#### Windows, Linux & macOS
```bash
alembic upgrade head
```

---

### Step 6: (Optional) Seed Sample Demo Data

#### Windows
```powershell
python -m app.seed
```

#### Linux & macOS
```bash
python3 -m app.seed
```

---

### Step 7: Start Development Server (Uvicorn)

#### Windows, Linux & macOS
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

## 2. Interactive API Documentation

Once Uvicorn is running, access the interactive OpenAPI documentation:
- **Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
- **OpenAPI Schema (JSON):** [http://127.0.0.1:8000/openapi.json](http://127.0.0.1:8000/openapi.json)
- **Health Check:** [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

---

## 3. Dedicated Cross-Platform Documentation

For complete, detailed instructions with troubleshooting, Docker PostgreSQL options, and migration commands, see:
- **[RUNNING_BACKEND.md](RUNNING_BACKEND.md)** (Full guide with Windows, Linux, and macOS commands).
- **[BACKEND_DOCUMENTATION.md](BACKEND_DOCUMENTATION.md)** (Architecture diagrams, schema ERDs, and API matrix).

---

## 4. Alembic Migration Commands

| Action | Command (All Platforms) |
| :--- | :--- |
| **Inspect Current Version** | `alembic current` |
| **View Revision History** | `alembic history --verbose` |
| **Generate New Migration** | `alembic revision --autogenerate -m "describe_change"` |
| **Apply All Migrations** | `alembic upgrade head` |
| **Rollback One Step** | `alembic downgrade -1` |
| **Rollback to Clean Slate** | `alembic downgrade base` |

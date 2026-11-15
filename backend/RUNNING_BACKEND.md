# Retaillet Backend — Cross-Platform Setup & Execution Guide

> **Platforms Supported:** Windows 10/11, Linux (Ubuntu/Debian/Fedora/RHEL), macOS (Apple Silicon & Intel)  
> **Backend Stack:** Python 3.10+, FastAPI, PostgreSQL 14+, SQLAlchemy 2.0 (Async), Alembic, Pydantic v2  
> **Default API Endpoint:** `http://127.0.0.1:8000`  
> **API Version 1 Root:** `http://127.0.0.1:8000/api/v1`  
> **Interactive Documentation:** `http://127.0.0.1:8000/docs`  

---

## Table of Contents
1. [Prerequisites by Platform](#1-prerequisites-by-platform)
2. [Step-by-Step Setup (Windows, Linux, macOS)](#2-step-by-step-setup)
   - [Step 1: Open Terminal & Navigate to Backend](#step-1-open-terminal--navigate-to-backend)
   - [Step 2: Create Python Virtual Environment](#step-2-create-python-virtual-environment)
   - [Step 3: Activate Virtual Environment](#step-3-activate-virtual-environment)
   - [Step 4: Upgrade Pip & Install Dependencies](#step-4-upgrade-pip--install-dependencies)
   - [Step 5: Configure Environment Variables (.env)](#step-5-configure-environment-variables-env)
   - [Step 6: Create PostgreSQL Database](#step-6-create-postgresql-database)
   - [Step 7: Apply Alembic Schema Migrations](#step-7-apply-alembic-schema-migrations)
   - [Step 8: (Optional) Seed Sample Demo Data](#step-8-optional-seed-sample-demo-data)
   - [Step 9: Launch Uvicorn Development Server](#step-9-launch-uvicorn-development-server)
3. [Running Frontend & Backend Concurrently](#3-running-frontend--backend-concurrently)
4. [Docker Setup for PostgreSQL (All Platforms)](#4-docker-setup-for-postgresql-all-platforms)
5. [Cross-Platform Troubleshooting](#5-cross-platform-troubleshooting)

---

## 1. Prerequisites by Platform

### Windows (10 / 11)
- **Python 3.10+**: Download from [python.org](https://www.python.org/) (ensure **"Add Python to PATH"** is checked).
- **PostgreSQL 14+**: Install via EDB installer or Docker Desktop.
- **Terminal:** Windows PowerShell or Command Prompt.

Verify installation:
```powershell
python --version
Get-Service -Name postgresql*
```

### Linux (Ubuntu / Debian / Fedora)
- **Python 3.10+ & venv**:
  ```bash
  # Ubuntu/Debian
  sudo apt update && sudo apt install -y python3 python3-pip python3-venv postgresql postgresql-contrib
  
  # Fedora/RHEL
  sudo dnf install -y python3 python3-pip postgresql-server postgresql-contrib
  ```
- **Verify PostgreSQL service:**
  ```bash
  sudo systemctl status postgresql
  # If stopped, start it:
  sudo systemctl start postgresql
  ```

### macOS (Apple Silicon & Intel)
- **Homebrew** installed (`/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`)
- **Python 3 & PostgreSQL:**
  ```bash
  brew install python@3.12 postgresql@16
  brew services start postgresql@16
  ```
- **Verify installation:**
  ```bash
  python3 --version
  brew services list
  ```

---

## 2. Step-by-Step Setup

### Step 1: Open Terminal & Navigate to Backend

#### Windows (PowerShell)
```powershell
cd "C:\Users\suhan\Documents\retaillet-billing\backend"
```

#### Windows (Command Prompt)
```cmd
cd C:\Users\suhan\Documents\retaillet-billing\backend
```

#### Linux & macOS (Bash / Zsh)
```bash
cd ~/Documents/retaillet-billing/backend
# Or relative path:
cd ./backend
```

---

### Step 2: Create Python Virtual Environment

#### Windows
```powershell
python -m venv .venv
```

#### Linux & macOS
```bash
python3 -m venv .venv
```

---

### Step 3: Activate Virtual Environment

#### Windows (PowerShell)
```powershell
.\.venv\Scripts\Activate.ps1
```
> **PowerShell Execution Policy Fix:** If you see `File ... cannot be loaded because running scripts is disabled`, run:
> ```powershell
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
> .\.venv\Scripts\Activate.ps1
> ```

#### Windows (Command Prompt)
```cmd
.venv\Scripts\activate.bat
```

#### Linux & macOS (Bash / Zsh)
```bash
source .venv/bin/activate
```

*Upon activation, your shell prompt will show `(.venv)` prefix.*

---

### Step 4: Upgrade Pip & Install Dependencies

> **Important on `greenlet` & `email-validator`:** SQLAlchemy 2.0's asynchronous extension (`sqlalchemy.ext.asyncio`) requires **`greenlet`** for asyncio concurrency, and Pydantic requires **`email-validator`** for validating customer email formats. Both are included in `requirements.txt`. Installing them ensures seamless execution across all platforms.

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

### Step 5: Configure Environment Variables (.env)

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

Open `.env` in any text editor and verify database connection details:
```ini
POSTGRES_USER="postgres"
POSTGRES_PASSWORD="postgres"
POSTGRES_SERVER="localhost"
POSTGRES_PORT=5432
POSTGRES_DB="retaillet_db"
DATABASE_URL="postgresql+asyncpg://postgres:postgres@localhost:5432/retaillet_db"
```

---

### Step 6: Create PostgreSQL Database

For full in-depth installation, user management, and credential troubleshooting, see the dedicated [PostgreSQL Complete Setup Guide](file:///C:/Users/suhan/Documents/retaillet-billing/backend/POSTGRESQL_SETUP_GUIDE.md).

Choose the setup strategy that matches your environment:

---

#### Strategy 1: Shared Superuser Setup (`postgres`)
*Best for solo developers who know the master password for user `postgres`.*

##### Option 1A: Built-In Python Script (No `psql` in PATH needed)
```powershell
python -m app.create_db
```

##### Option 1B: PostgreSQL CLI (`psql`)
- **Windows (PowerShell / CMD):**
  ```powershell
  # If psql is in PATH:
  psql -U postgres -c "CREATE DATABASE retaillet_db;"

  # If "psql is not recognized", use full binary path:
  & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE retaillet_db;"
  ```
- **Linux (Bash):**
  ```bash
  sudo -u postgres psql -c "CREATE DATABASE retaillet_db;"
  ```
- **macOS (Zsh):**
  ```bash
  createdb -U postgres retaillet_db
  # Or:
  psql -U postgres -c "CREATE DATABASE retaillet_db;"
  ```

---

#### Strategy 2: Dedicated Isolated User & Database (`retaillet_user`)
*Recommended if a family member, student, or coworker uses PostgreSQL on this machine for their own project. Keeps existing projects and passwords 100% untouched and safe!*

##### Via pgAdmin 4 (GUI - No Command Line Needed):
1. Open **pgAdmin 4** &rarr; expand **Servers** &rarr; **PostgreSQL 18**.
2. Right-click **Login/Group Roles** &rarr; **Create** &rarr; **Login/Group Role...**
   - **General Tab:** Name = `retaillet_user`
   - **Definition Tab:** Password = `retaillet_pass` *(or your choice)*
   - **Privileges Tab:** Can login = `Yes`, Create database = `Yes` &rarr; click **Save**.
3. Right-click **Databases** &rarr; **Create** &rarr; **Database...**
   - **General Tab:** Database = `retaillet_db`, Owner = `retaillet_user` &rarr; click **Save**.
4. In `backend/.env`, set:
   ```ini
   POSTGRES_USER="retaillet_user"
   POSTGRES_PASSWORD="retaillet_pass"
   POSTGRES_DB="retaillet_db"
   ```

##### Via CLI (`psql`):
- **Windows (PowerShell):**
  ```powershell
  & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;"
  & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE retaillet_db OWNER retaillet_user;"
  & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d retaillet_db -c "GRANT ALL ON SCHEMA public TO retaillet_user;"
  ```
- **Linux (Bash):**
  ```bash
  sudo -u postgres psql -c "CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;"
  sudo -u postgres psql -c "CREATE DATABASE retaillet_db OWNER retaillet_user;"
  sudo -u postgres psql -d retaillet_db -c "GRANT ALL ON SCHEMA public TO retaillet_user;"
  ```
- **macOS (Zsh):**
  ```bash
  psql -U postgres -c "CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;"
  psql -U postgres -c "CREATE DATABASE retaillet_db OWNER retaillet_user;"
  psql -U postgres -d retaillet_db -c "GRANT ALL ON SCHEMA public TO retaillet_user;"
  ```

---

### Step 7: Apply Alembic Schema Migrations

Run on any platform with the `(.venv)` active:

#### Windows
```powershell
alembic upgrade head
```

#### Linux & macOS
```bash
alembic upgrade head
```

*This creates all 13 relational tables, indexes, and foreign keys.*

---

### Step 8: (Optional) Seed Sample Demo Data

Populates realistic catalog items (iPhone 15, OLED TV, groceries), customers, and sample POS transactions:

#### Windows
```powershell
python -m app.seed
```

#### Linux & macOS
```bash
python3 -m app.seed
```

---

### Step 9: Launch Uvicorn Development Server

#### Windows
```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### Linux & macOS
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The server is now live at `http://127.0.0.1:8000`!
- **Interactive OpenAPI Documentation:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc Documentation:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
- **Health Check Probe:** [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

---

## 3. Running Frontend & Backend Concurrently

Open **two terminal windows**:

### Terminal 1: Backend (FastAPI)
#### Windows
```powershell
cd "C:\Users\suhan\Documents\retaillet-billing\backend"
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### Linux & macOS
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

### Terminal 2: Frontend (Next.js)
#### Windows, Linux & macOS
```bash
# Navigate to project root
cd "C:\Users\suhan\Documents\retaillet-billing"   # Windows
# or: cd ~/Documents/retaillet-billing            # Linux/macOS

npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The dashboard will display a green pulsing **`FastAPI Live`** badge!

---

## 4. Docker Setup for PostgreSQL (All Platforms)

If you prefer running PostgreSQL without installing it directly on your host OS:

### Windows (PowerShell)
```powershell
docker run --name retaillet-postgres `
  -e POSTGRES_USER=postgres `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=retaillet_db `
  -p 5432:5432 `
  -d postgres:16-alpine
```

### Linux & macOS (Bash / Zsh)
```bash
docker run --name retaillet-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=retaillet_db \
  -p 5432:5432 \
  -d postgres:16-alpine
```

### Stop / Restart Docker Container (All Platforms)
```bash
docker stop retaillet-postgres
docker start retaillet-postgres
```

---

## 5. Cross-Platform Troubleshooting

### Issue 1: Port 8000 already in use
Terminate the process occupying port 8000:

#### Windows (PowerShell)
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process -Force
```

#### Linux & macOS (Bash / Zsh)
```bash
lsof -ti:8000 | xargs kill -9
```

---

### Issue 2: PostgreSQL Connection Refused on Port 5432
Check service status and start PostgreSQL:

#### Windows (PowerShell)
```powershell
Get-Service -Name postgresql*
Start-Service -Name postgresql*
```

#### Linux (Systemd)
```bash
sudo systemctl status postgresql
sudo systemctl restart postgresql
```

#### macOS (Homebrew)
```bash
brew services list
brew services restart postgresql@16
```

---

### Issue 3: Rollback Database Migration (All Platforms)
```bash
alembic downgrade -1
```

---

### Issue 4: ModuleNotFoundError: No module named 'greenlet'
- **Cause:** SQLAlchemy 2.0 asynchronous execution (`sqlalchemy.ext.asyncio` with `asyncpg`) requires the `greenlet` C-extension for asyncio event loop concurrency.
- **Fix:** In your active virtual environment, install `greenlet`:
  ```powershell
  # Windows
  pip install greenlet
  # Linux & macOS
  pip install greenlet
  ```

---

### Issue 5: ImportError: email-validator is not installed
- **Cause:** Pydantic v2 requires `email-validator` to enforce RFC-compliant email address validation on schemas using `EmailStr` (such as customer email fields in `app/schemas/customer.py`).
- **Fix:** In your active virtual environment, install `email-validator`:
  ```powershell
  # Windows
  pip install email-validator
  # Or with Pydantic email extras:
  pip install "pydantic[email]"

  # Linux & macOS
  pip install email-validator
  # Or:
  pip install "pydantic[email]"
  ```
> *Note:* Retaillet schemas include an automatic fallback to standard string types if `email-validator` is absent, preventing system startup failures.

---

*Retaillet Enterprise System — Engineered for Universal Cross-Platform Execution.*

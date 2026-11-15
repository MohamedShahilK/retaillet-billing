# Retaillet CLI & Development Commands Reference

> **Document Version:** 1.2.0  
> **Project:** Retaillet Business Billing & POS System  
> **Scope:** Complete reference of all terminal, package manager, build, testing, deployment, and backend commands across Windows, Linux, and macOS.

---

## 1. Project Initialization & Dependencies

### Install Essential Production Packages

#### Windows (PowerShell / CMD)
```powershell
cd "C:\Users\suhan\Documents\retaillet-billing"
npm install lucide-react clsx tailwind-merge
```

#### Linux & macOS (Bash / Zsh)
```bash
cd ~/Documents/retaillet-billing
npm install lucide-react clsx tailwind-merge
```

---

## 2. Daily Development Workflows (Frontend)

### Run Local Development Server

#### Windows, Linux & macOS
```bash
# Starts Turbopack-powered Next.js dev server on http://localhost:3000
npm run dev
```

### Type Checking & Linting

#### Windows, Linux & macOS
```bash
# Run TypeScript compiler checks without emitting files
npx tsc --noEmit

# Run ESLint to verify code quality and rule conformance
npm run lint
```

### Production Build & Local Preview

#### Windows, Linux & macOS
```bash
# Create optimized production build
npm run build

# Start production server
npm run start
```

---

## 3. Maintenance & Clean Operations

### Clean Build Cache

#### Windows (PowerShell)
```powershell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
npm run build
```

#### Windows (Command Prompt)
```cmd
rmdir /s /q .next
npm run build
```

#### Linux & macOS (Bash / Zsh)
```bash
rm -rf .next
npm run build
```

---

### Reinstall Dependencies Cleanly

#### Windows (PowerShell)
```powershell
Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
npm install
```

#### Windows (Command Prompt)
```cmd
rmdir /s /q node_modules
del package-lock.json
npm install
```

#### Linux & macOS (Bash / Zsh)
```bash
rm -rf node_modules package-lock.json
npm install
```

---

## 4. PDF Generation & Documentation Export

### Generate PDF via Headless Chromium / Chrome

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
# Or using Chromium:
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

## 5. Git & Source Control Workflow

#### Windows, Linux & macOS
```bash
# Initialize repository
git init

# Stage all files
git add .

# Initial commit
git commit -m "feat: complete Retaillet POS billing system with Next.js, React 19, FastAPI, PostgreSQL, and Alembic"
```

---

## 6. Python FastAPI Backend & Alembic Database Workflows

### Setup Backend Virtual Environment & Dependencies

> **Note on `greenlet` & `email-validator`:** Required by SQLAlchemy 2.0 (`sqlalchemy[asyncio]`) and Pydantic (`pydantic[email]`).

#### Windows (PowerShell)
```powershell
cd "C:\Users\suhan\Documents\retaillet-billing\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install greenlet email-validator
pip install -r requirements.txt
```
*(If PowerShell blocks script execution, run: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` and retry).*

#### Windows (Command Prompt)
```cmd
cd C:\Users\suhan\Documents\retaillet-billing\backend
python -m venv .venv
.venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install greenlet email-validator
pip install -r requirements.txt
```

#### Linux & macOS (Bash / Zsh)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install --upgrade pip
pip install greenlet email-validator
pip install -r requirements.txt
```

---

### Environment Configuration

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

---

### Database Creation in PostgreSQL

For complete installation steps, GUI walkthroughs, and security practices, refer to [POSTGRESQL_SETUP_GUIDE.md](file:///C:/Users/suhan/Documents/retaillet-billing/POSTGRESQL_SETUP_GUIDE.md).

#### Strategy 1: Shared Superuser (`postgres`)

##### Option 1A: Automatic Python Script (No `psql` in PATH required)
```powershell
python -m app.create_db
```

##### Option 1B: PostgreSQL CLI (`psql`)
- **Windows (PowerShell / CMD):**
  ```powershell
  # Standard command:
  psql -U postgres -c "CREATE DATABASE retaillet_db;"

  # If "psql is not recognized", use full executable path:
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
*(Recommended for shared computers to guarantee zero risk to existing projects)*

##### Windows (PowerShell)
```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE retaillet_db OWNER retaillet_user;"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d retaillet_db -c "GRANT ALL ON SCHEMA public TO retaillet_user;"
```

##### Linux (Bash)
```bash
sudo -u postgres psql -c "CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE retaillet_db OWNER retaillet_user;"
sudo -u postgres psql -d retaillet_db -c "GRANT ALL ON SCHEMA public TO retaillet_user;"
```

##### macOS (Zsh)
```bash
psql -U postgres -c "CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;"
psql -U postgres -c "CREATE DATABASE retaillet_db OWNER retaillet_user;"
psql -U postgres -d retaillet_db -c "GRANT ALL ON SCHEMA public TO retaillet_user;"
```

---

### Database Migrations via Alembic

#### Windows, Linux & macOS (with venv active)
```bash
# Ensure you are inside the backend directory with .venv active
cd backend

# Run all pending migrations up to the latest revision (head)
alembic upgrade head

# Inspect current revision status
alembic current

# View migration history with detailed docstrings
alembic history --verbose

# Generate a new autogenerated migration after editing SQLAlchemy models
alembic revision --autogenerate -m "describe_schema_change"

# Rollback one migration step
alembic downgrade -1

# Rollback all migrations to clean database
alembic downgrade base
```

---

### Database Seeding (Sample Demo Catalog & Invoices)

#### Windows (PowerShell / CMD)
```powershell
python -m app.seed
```

#### Linux & macOS (Bash / Zsh)
```bash
python3 -m app.seed
```

---

### Run FastAPI Backend Server (Uvicorn)

#### Windows, Linux & macOS
```bash
# Run Uvicorn ASGI server with hot-reload enabled (http://127.0.0.1:8000)
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

### Backend Syntax Verification & Bytecode Compilation

#### Windows (PowerShell / CMD)
```powershell
python -m compileall app
```

#### Linux & macOS (Bash / Zsh)
```bash
python3 -m compileall app
```

---

### Process Termination (Freeing Port 8000 or 3000)

#### Windows (PowerShell)
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process -Force
```

#### Linux & macOS (Bash / Zsh)
```bash
lsof -ti:8000 | xargs kill -9
```

---

### Common Dependency Fixes

#### Install Async Database & Validation Extensions
```bash
# Required for async SQLAlchemy (greenlet) and Pydantic EmailStr validation (email-validator)
pip install greenlet email-validator
```

---

*Keep this document updated as new build pipelines or deployment scripts are added.*

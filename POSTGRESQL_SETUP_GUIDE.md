# Retaillet POS - PostgreSQL Complete Installation & Configuration Guide

Comprehensive, cross-platform PostgreSQL database setup, administration, and credentials management manual covering **Windows (10/11)**, **Linux (Ubuntu/Debian/Fedora)**, and **macOS (Apple Silicon & Intel)**.

---

## Table of Contents
1. [Overview & Architecture](#1-overview--architecture)
2. [Fresh PostgreSQL Installation Guide](#2-fresh-postgresql-installation-guide)
   - [Windows (EDB Graphical Installer)](#windows-edb-graphical-installer)
   - [Linux (Ubuntu / Debian / Fedora)](#linux-ubuntu--debian--fedora)
   - [macOS (Homebrew / Postgres.app)](#macos-homebrew--postgresapp)
3. [Choosing Your Setup Strategy](#3-choosing-your-setup-strategy)
   - [Strategy A: Shared Superuser (`postgres`)](#strategy-a-shared-superuser-postgres)
   - [Strategy B: Dedicated Isolated User (`retaillet_user`) - Recommended for Shared PCs](#strategy-b-dedicated-isolated-user-retaillet_user---recommended-for-shared-pcs)
4. [Step-by-Step Implementation: Strategy A (Default Superuser)](#4-step-by-step-implementation-strategy-a-default-superuser)
   - [Option A1: Automatic Python Script](#option-a1-automatic-python-script)
   - [Option A2: PostgreSQL CLI (`psql`)](#option-a2-postgresql-cli-psql)
   - [Option A3: pgAdmin 4 GUI](#option-a3-pgadmin-4-gui)
5. [Step-by-Step Implementation: Strategy B (Dedicated Isolated User)](#5-step-by-step-implementation-strategy-b-dedicated-isolated-user)
   - [Why Use an Isolated User?](#why-use-an-isolated-user)
   - [Option B1: pgAdmin 4 GUI Walkthrough (Zero CLI)](#option-b1-pgadmin-4-gui-walkthrough-zero-cli)
   - [Option B2: Command Line Walkthrough (`psql`)](#option-b2-command-line-walkthrough-psql)
6. [Configuring Retaillet Environment (`.env`)](#6-configuring-retaillet-environment-env)
   - [Credentials for Strategy A](#credentials-for-strategy-a)
   - [Credentials for Strategy B](#credentials-for-strategy-b)
   - [Handling Special Characters in Passwords](#handling-special-characters-in-passwords)
7. [PostgreSQL 15+ Schema Permission Requirements](#7-postgresql-15-schema-permission-requirements)
8. [Verifying Connections & Troubleshooting](#8-verifying-connections--troubleshooting)
   - [Verify Database Service Status](#verify-database-service-status)
   - [Common Errors & Instant Fixes](#common-errors--instant-fixes)

---

## 1. Overview & Architecture

Retaillet utilizes PostgreSQL 14+ with an asynchronous SQLAlchemy 2.0 engine powered by `asyncpg` for high-throughput POS checkout transactions and offline Alembic migrations powered by `psycopg2-binary`.

```mermaid
graph TD
    A[Next.js POS Frontend :3000] -->|REST HTTP / JSON| B[FastAPI Backend :8000]
    B -->|Async Connection Pool| C[(PostgreSQL Database :5432)]
    subgraph PostgreSQL Instance
        D[retaillet_db]
        E[Existing / Other Projects]
    end
    C --> D
    C -. Isolated from .-> E
```

---

## 2. Fresh PostgreSQL Installation Guide

### Windows (EDB Graphical Installer)

1. **Download Official Installer:**
   - Visit the official EnterpriseDB download repository: [https://www.enterprisedb.com/downloads/postgres-postgresql-downloads](https://www.enterprisedb.com/downloads/postgres-postgresql-downloads)
   - Select version **16**, **17**, or **18** for Windows x86-64.
2. **Run Installer Wizard:**
   - Right-click the `.exe` and select **Run as Administrator**.
   - **Installation Directory:** Keep default (`C:\Program Files\PostgreSQL\<version>`).
   - **Components:** Ensure all 4 components are checked:
     - PostgreSQL Server
     - pgAdmin 4 (GUI tool)
     - Stack Builder (optional)
     - Command Line Tools (`psql`, `pg_dump`, `pg_isready`)
   - **Data Directory:** Keep default (`C:\Program Files\PostgreSQL\<version>\data`).
   - **Superuser Password:** Enter a memorable password for user `postgres` (e.g. `postgres` or your secure password). **Write this password down!**
   - **Port:** Keep default `5432`.
   - **Locale:** Keep `[Default locale]`.
3. **Finish & Add to PATH (Optional but Recommended):**
   - In Windows PowerShell (Run as Administrator):
     ```powershell
     [Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Program Files\PostgreSQL\18\bin", [EnvironmentVariableTarget]::Machine)
     ```
   *(Replace `18` with your installed version if different).*

---

### Linux (Ubuntu / Debian / Fedora)

#### Ubuntu / Debian (APT)
```bash
# 1. Update package lists
sudo apt update

# 2. Install PostgreSQL and contrib tools
sudo apt install -y postgresql postgresql-contrib

# 3. Ensure service is active and starts on boot
sudo systemctl enable postgresql
sudo systemctl start postgresql
sudo systemctl status postgresql

# 4. Set password for the default 'postgres' system role
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'postgres';"
```

#### Fedora / RHEL (DNF)
```bash
# 1. Install PostgreSQL server
sudo dnf install -y postgresql-server postgresql-contrib

# 2. Initialize the database cluster
sudo postgresql-setup --initdb

# 3. Start and enable service
sudo systemctl enable postgresql
sudo systemctl start postgresql

# 4. Set password
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'postgres';"
```

---

### macOS (Homebrew / Postgres.app)

#### Method 1: Homebrew (Recommended for Developers)
```bash
# 1. Install PostgreSQL
brew install postgresql@16

# 2. Start PostgreSQL service
brew services start postgresql@16

# 3. Verify service is running
brew services list

# 4. Set password for postgres user
createuser -s postgres
psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'postgres';"
```

#### Method 2: Postgres.app (Menu Bar GUI)
1. Download from [https://postgresapp.com/](https://postgresapp.com/).
2. Drag `Postgres.app` into `/Applications`.
3. Open `Postgres.app` and click **Initialize** to create a new cluster.
4. Add CLI tools to your path:
   ```bash
   sudo mkdir -p /etc/paths.d &&
   echo /Applications/Postgres.app/Contents/Versions/latest/bin | sudo tee /etc/paths.d/postgresapp
   ```

---

## 3. Choosing Your Setup Strategy

| Feature | Strategy A: Superuser (`postgres`) | Strategy B: Dedicated Isolated User (`retaillet_user`) |
| :--- | :--- | :--- |
| **Best Used When** | Solo developer, dedicated computer, single project. | **Shared PC** (e.g. sister/colleague has another project), multi-tenant. |
| **Access Level** | Full superuser privileges across entire database server. | Restricted solely to `retaillet_db`. |
| **Interference Risk** | High if credentials or tables are modified accidentally. | **Zero risk** — cannot read, alter, or drop other projects' databases. |
| **Password** | Must know the master `postgres` installation password. | You pick your own custom password for `retaillet_user`. |

---

## 4. Step-by-Step Implementation: Strategy A (Default Superuser)

Use this strategy if you know the password for the superuser `postgres`.

### Option A1: Automatic Python Script

From your `backend` directory with `.venv` active:

#### Windows (PowerShell)
```powershell
cd C:\Users\suhan\Documents\retaillet-billing\backend
.\.venv\Scripts\python.exe -m app.create_db
```

#### Linux & macOS
```bash
cd backend
python3 -m app.create_db
```

---

### Option A2: PostgreSQL CLI (`psql`)

#### Windows (PowerShell / CMD)
```powershell
# Using full binary path (works regardless of PATH configuration)
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE retaillet_db;"
```

#### Linux
```bash
sudo -u postgres psql -c "CREATE DATABASE retaillet_db;"
```

#### macOS
```bash
createdb -U postgres retaillet_db
# Or:
psql -U postgres -c "CREATE DATABASE retaillet_db;"
```

---

### Option A3: pgAdmin 4 GUI

1. Open **pgAdmin 4** from Start Menu / Applications.
2. Under **Servers**, click **PostgreSQL 18** and authenticate with the `postgres` password.
3. Right-click **Databases** &rarr; select **Create** &rarr; **Database...**
4. Set **Database**: `retaillet_db`.
5. Set **Owner**: `postgres`.
6. Click **Save**.

---

## 5. Step-by-Step Implementation: Strategy B (Dedicated Isolated User)

> **Recommended for Shared Computers**: If your sister or a colleague is using PostgreSQL on this machine for their own project, use Strategy B. This creates a dedicated user and isolated database without touching their existing databases or altering their passwords.

### Why Use an Isolated User?
1. **Safety:** Retaillet has zero access to other databases on this machine.
2. **Independence:** You choose your own username and password without having to know or reset the master `postgres` password.
3. **Clean Teardown:** If you ever remove Retaillet, dropping `retaillet_db` and `retaillet_user` leaves the rest of the system completely unaffected.

---

### Option B1: pgAdmin 4 GUI Walkthrough (Zero CLI)

If pgAdmin 4 is already connected to PostgreSQL on this PC:

#### Step 1: Create the Dedicated User Role
1. In pgAdmin 4's left sidebar, expand your server (**PostgreSQL 18**).
2. Right-click **Login/Group Roles** &rarr; **Create** &rarr; **Login/Group Role...**
3. In the **General** tab:
   - **Name**: `retaillet_user`
4. In the **Definition** tab:
   - **Password**: `retaillet_pass` *(or your preferred password)*
5. In the **Privileges** tab:
   - Toggle **Can login?**: `Yes`
   - Toggle **Create database?**: `Yes`
6. Click **Save**.

#### Step 2: Create the Dedicated Database
1. Right-click **Databases** &rarr; **Create** &rarr; **Database...**
2. In the **General** tab:
   - **Database**: `retaillet_db`
   - **Owner**: Select `retaillet_user` from the dropdown.
3. Click **Save**.

#### Step 3: Grant Schema Privileges (PostgreSQL 15+)
1. In pgAdmin 4, select **Tools** &rarr; **Query Tool**.
2. Paste and run (<kbd>F5</kbd>):
   ```sql
   \c retaillet_db
   GRANT ALL ON SCHEMA public TO retaillet_user;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO retaillet_user;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO retaillet_user;
   ```

---

### Option B2: Command Line Walkthrough (`psql`)

If you have access to `psql` (or run through your sister's active session):

#### Windows (PowerShell)
```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE retaillet_db OWNER retaillet_user;"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d retaillet_db -c "GRANT ALL ON SCHEMA public TO retaillet_user;"
```

#### Linux (Bash)
```bash
sudo -u postgres psql <<EOF
CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;
CREATE DATABASE retaillet_db OWNER retaillet_user;
\c retaillet_db
GRANT ALL ON SCHEMA public TO retaillet_user;
EOF
```

#### macOS (Zsh)
```bash
psql -U postgres <<EOF
CREATE USER retaillet_user WITH PASSWORD 'retaillet_pass' CREATEDB;
CREATE DATABASE retaillet_db OWNER retaillet_user;
\c retaillet_db
GRANT ALL ON SCHEMA public TO retaillet_user;
EOF
```

---

## 6. Configuring Retaillet Environment (`.env`)

Open `backend/.env` in your text editor.

### Credentials for Strategy A (Shared Superuser)
```ini
POSTGRES_USER="postgres"
POSTGRES_PASSWORD="your_postgres_password"
POSTGRES_SERVER="localhost"
POSTGRES_PORT=5432
POSTGRES_DB="retaillet_db"
```

### Credentials for Strategy B (Dedicated Isolated User)
```ini
POSTGRES_USER="retaillet_user"
POSTGRES_PASSWORD="retaillet_pass"
POSTGRES_SERVER="localhost"
POSTGRES_PORT=5432
POSTGRES_DB="retaillet_db"
```

> **Automatic URL Assembly:** You do **not** need to manually construct `DATABASE_URL` or `SYNC_DATABASE_URL`. The Retaillet backend automatically generates both asynchronous (`asyncpg`) and synchronous (`psycopg2`) connection strings using the user, password, server, port, and database specified above!

### Handling Special Characters in Passwords
If your password contains special characters such as `@`, `:`, `/`, `?`, `#`, or `%`, URL-encode them if writing explicit connection strings, or simply set them in quotes in `POSTGRES_PASSWORD="p@ss#word"` so Retaillet's Pydantic settings handles them safely.

Common URL encodes:
- `@` &rarr; `%40`
- `:` &rarr; `%3A`
- `/` &rarr; `%2F`
- `#` &rarr; `%23`
- `%` &rarr; `%25`

---

## 7. PostgreSQL 15+ Schema Permission Requirements

Starting in PostgreSQL 15, the default public schema permissions were tightened: non-owner users cannot create tables in schema `public` without explicit grants.

Retaillet handles this automatically if `retaillet_user` is made the **Owner** of `retaillet_db`.

If you receive `permission denied for schema public` during Alembic migrations:
```sql
-- Connect to retaillet_db as postgres superuser:
\c retaillet_db

-- Grant full control over public schema:
GRANT ALL ON SCHEMA public TO retaillet_user;
GRANT ALL ON ALL TABLES IN SCHEMA public TO retaillet_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO retaillet_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO retaillet_user;
```

---

## 8. Verifying Connections & Troubleshooting

### Verify Database Service Status

#### Windows (PowerShell)
```powershell
# Check if service is running
Get-Service -Name postgresql*

# Probe port 5432
& "C:\Program Files\PostgreSQL\18\bin\pg_isready.exe" -h localhost -p 5432
```

#### Linux
```bash
sudo systemctl status postgresql
pg_isready -h localhost -p 5432
```

#### macOS
```bash
brew services list | grep postgresql
pg_isready -h localhost -p 5432
```

---

### Common Errors & Instant Fixes

#### 1. `password authentication failed for user ...`
- **Cause:** The password in `backend/.env` does not match PostgreSQL's stored hash.
- **Fix:** If using Strategy A, ensure `POSTGRES_PASSWORD` matches the password you entered during installation. If using Strategy B, ensure you created `retaillet_user` with the matching password.

#### 2. `psql : The term 'psql' is not recognized`
- **Cause:** `C:\Program Files\PostgreSQL\<version>\bin` is not in Windows system `PATH`.
- **Fix:** Either execute using full path: `& "C:\Program Files\PostgreSQL\18\bin\psql.exe"` or run `python -m app.create_db`, which connects directly via Python without needing `psql`.

#### 3. `ModuleNotFoundError: No module named 'greenlet'`
- **Cause:** SQLAlchemy async extensions require the `greenlet` C-extension.
- **Fix:** In your backend virtual environment, run:
  ```powershell
  pip install greenlet
  # Or:
  pip install "sqlalchemy[asyncio]"
  ```

#### 4. `ModuleNotFoundError: No module named 'asyncpg'`
- **Cause:** Command was executed in a terminal where `.venv` was not activated.
- **Fix:** Run `.\.venv\Scripts\Activate.ps1` or run directly with `.\.venv\Scripts\python.exe -m app.create_db`.

#### 5. `ImportError: email-validator is not installed`
- **Cause:** Pydantic v2 requires `email-validator` when verifying RFC-compliant email fields (`EmailStr`).
- **Fix:** In your backend virtual environment, run:
  ```powershell
  pip install email-validator
  # Or:
  pip install "pydantic[email]"
  ```
> *Note:* Retaillet includes an automatic fallback to standard string types if `email-validator` is absent, preventing system startup failures.

---

## 9. Complete Execution Checklist

Once your database is created using either Strategy A or Strategy B:

```powershell
cd C:\Users\suhan\Documents\retaillet-billing\backend

# 1. Activate Virtual Environment
.\.venv\Scripts\Activate.ps1

# 2. Install dependencies (including greenlet and email-validator)
pip install greenlet email-validator
pip install -r requirements.txt

# 3. Apply Alembic migrations (creates 13 relational tables)
alembic upgrade head

# 4. Seed realistic demo data
python -m app.seed

# 5. Launch FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

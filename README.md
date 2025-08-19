# 🚀 Flask + Cloud Spanner Service

> **Replace all placeholders** like the package name, service title, and repository URL as you set this up.

A production-ready Python service using **Flask 3.x**, **SQLAlchemy** configured for **Cloud Spanner** (via emulator for local dev), and **Alembic** migrations. It includes Poetry for dependency management, Ruff + Pyright for lint/format/typecheck, Pytest for testing, Docker Compose for local development, and hot-reload / Gunicorn for production.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Local Quick Start (Docker)](#local-quick-start-docker)
- [Environment Variables](#environment-variables)
- [Scripts & Common Tasks](#scripts--common-tasks)
- [Database: Spanner (Emulator) & Migrations](#database-spanner-emulator--migrations)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Development Workflow Tips](#development-workflow-tips)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

This service exposes REST endpoints with **Flask** and persists data in **Google Cloud Spanner**. It uses **SQLAlchemy ORM** (with the Spanner dialect) and **Alembic migrations** adapted for Spanner.  

Key highlights:

- Flask 3.x app with centralized config + logging.
- SQLAlchemy 2.x ORM with `sqlalchemy-spanner`.
- Alembic migrations with **custom helpers** for Spanner.
- **Docker Compose** spins up the Spanner emulator and service.
- **Developer ergonomics**: hot-reload in dev, Gunicorn in prod.
- **Quality gates**: Ruff, Pyright, Pytest with coverage.

---

## Tech Stack

- **Language**: Python 3.12  
- **Framework**: Flask 3.1  
- **ORM**: SQLAlchemy 2.x (`sqlalchemy-spanner`)  
- **DB (local)**: Cloud Spanner Emulator (gRPC: `9010`, Admin HTTP: `9020`)  
- **Migrations**: Alembic (with Spanner helpers)  
- **Testing**: Pytest + Coverage  
- **Tooling**: Poetry, Ruff, Pyright  
- **Server**: Gunicorn  
- **Containerization**: Docker + Compose  

---

## Local Quick Start (Docker)

The **easiest** way to run everything locally (service + emulator + DB bootstrap):

```bash
# 0) Ensure Docker is running
# 1) Copy env template
# 2) Add env vars
cp .env.template .env

# 2) Build & start services
docker compose up --build

# 3) Service available at
#    http://localhost:8080
#    Spanner gRPC: localhost:9010
#    Spanner Admin: localhost:9020

# 4) Stop
docker compose down
```

---

## Environment Variables

The most relevant envs (see `.env`):

| Variable                       | Required | Default          | Notes                                                                     |
|--------------------------------|:--------:|------------------|---------------------------------------------------------------------------|
| `FLASK_ENV`                    |    ✕     | `development`    | `development`, `test`, or `production`                          |
| `PORT`                         |    ✕     | `8080`           | HTTP port for the Flask app                                           |
| `OPERATING_TIMEZONE`           |    ✕     | `Europe/London`  | For logs/time handling                                                |
| `GCP_PROJECT`                  |    ✕     | –                  | Used by some GCP libs when connecting to real GCP                     |
| `DB_PROJECT_ID`                |    ✓     | –                  | Spanner project ID                                                    |
| `DB_INSTANCE_ID`               |    ✓     | –                  | Spanner instance ID                                                   |
| `DB_ID`                        |    ✓     | –                  | Spanner database ID                                                   |
| `SPANNER_EMULATOR_HOST`        |    ✓     | localhost:9010.    | Critical for SQLAlchemy to connect to emulator. In Docker: `db:9010`|
| `DB_RUN_MIGRATIONS_ON_STARTUP` |    ✕     | `False`          | Run Alembic migrations on startup if set to `True`.                 |

---

## Scripts & Common Tasks

All tasks are in the `Makefile`.

### Development

```bash
make serve-local   # hot reload dev server
make serve         # run with Gunicorn
```

### Code Quality

```bash
make lint          # Ruff lint
make format        # Ruff format
make typecheck     # Pyright type checking
make check         # Lint + Format + Typecheck + Test
```

### Database

```bash
make db-generate   # Create new Alembic migration from db models
make db-apply      # Apply migrations
make db-rollback   # Rollback last migration
make db-history    # Show migration history
make db-current    # Show current migration
```

### Testing

```bash
make test          # Run pytest + coverage
```

---

## Database: Spanner (Emulator) & Migrations

- Uses **SQLAlchemy** with the Spanner dialect.
- Migrations powered by **Alembic**, with Spanner-specific helpers.

**Generate & Apply Migration**

```bash
make db-generate
make db-apply
```

Migrations also run automatically on startup if:

```env
DB_RUN_MIGRATIONS_ON_STARTUP=True
```

---

## Testing

Run with **Pytest**:

```bash
make test
```

Includes coverage reporting (default threshold `85%`).

---

## Project Structure

```text
.
├── my_app/               # Application source
│   ├── config/           # Config & env loading
│   ├── database/         # DB session + on start up migration logic
│   ├── logger/           # Logging setup
│   └── ...
├── migrations/           # Alembic migration scripts
├── alembic.ini           # Alembic config
├── Dockerfile            # Service image
├── docker-compose.yml    # Local dev (Spanner + app)
├── Makefile              # Common commands
├── pyproject.toml        # Poetry, lint, test config
├── .env.template         # Example environment variables
└── tests/                # Pytest-based test suite
```

---

## Development Workflow Tips

- Use **`make serve-local`** for hot reload during dev.
- **Docker Compose** bundles the Spanner emulator + app for quick setup.
- **Poetry** ensures reproducible dependencies (`poetry.lock`).
- Run `make check` before commits to pass lint, typecheck, and tests.
- Export `requirements.txt` for prod builds (Optional with Poetry already installed) with:

```bash
make freeze-reqs
make freeze-reqs-dev
```

---

## Troubleshooting

**Service fails to connect to Spanner**

- Is the emulator running? (`docker ps`)
- Local: `SPANNER_EMULATOR_HOST=localhost:9010`
- In Docker: `SPANNER_EMULATOR_HOST=db:9010`
- Ensure `DB_PROJECT_ID`, `DB_INSTANCE_ID`, `DB_ID` match emulator bootstrap.

**Migrations not applying**

- Check `alembic.ini` points to the right env.
- Ensure `DB_RUN_MIGRATIONS_ON_STARTUP=True` if relying on auto-migrate.

**Typecheck errors**

- Run `make typecheck` and ensure `pyright` is installed via Poetry.

---

## License

MIT ©

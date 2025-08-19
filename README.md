# 🚀 FastAPI + Cloud Spanner Service

> **Replace all placeholders** like the package name, service title, and repository URL as you set this up.

A production-ready Python service using FastAPI, SQLAlchemy configured for Cloud Spanner (via emulator for local dev), and Alembic migrations. It includes Poetry for dependency management, Ruff + Pyright for lint/format/typecheck, Pytest for testing, Docker Compose for local development, Uvicorn for hot-reload, and Gunicorn (uvicorn workers) for production.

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

This service exposes REST endpoints with FastAPI and persists data in Google Cloud Spanner. It uses SQLAlchemy ORM (with the Spanner dialect) and Alembic migrations adapted for Spanner.

Key highlights:



SQLAlchemy 2.x ORM with sqlalchemy-spanner.

Alembic migrations with Spanner support.



Developer ergonomics: Uvicorn hot-reload in dev, Gunicorn+Uvicorn worker in prod.

Quality gates: Ruff, Pyright, Pytest with coverage.

Built-in OpenAPI docs at /docs and /redoc.

Key highlights:

- **FastAPI** app with centralized config + structured JSON logging.
- SQLAlchemy 2.x ORM with `sqlalchemy-spanner`.
- Alembic migrations with **custom helpers** for Spanner.
- **Docker Compose** spins up the Spanner emulator and service.
- **Developer ergonomics**: Uvicorn hot-reload in dev, Gunicorn+Uvicorn worker in prod.
- **Quality gates**: Ruff, Pyright, Pytest with coverage.
- Built-in OpenAPI docs at **/docs** and **/redoc**.

---

## Tech Stack

- **Language**: Python 3.12  
- **Framework**: FastAPI
- **ORM**: SQLAlchemy 2.x (`sqlalchemy-spanner`)  
- **DB (local)**: Cloud Spanner Emulator (gRPC: `9010`, Admin HTTP: `9020`)  
- **Migrations**: Alembic (with Spanner helpers)  
- **Testing**: Pytest + Coverage  
- **Tooling**: Poetry, Ruff, Pyright  
- **Server**: Uvicorn (dev), Gunicorn with uvicorn.workers.UvicornWorker (prod)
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
#    OpenAPI: http://localhost:8080/docs  (Swagger UI)
#             http://localhost:8080/redoc (ReDoc)
#    Spanner gRPC: localhost:9010
#    Spanner Admin: localhost:9020

# 4) Stop
docker compose down
```

---

## Environment Variables

The most relevant envs (see `.env`):

| Variable                       | Required | Default          | Notes                                                                 |
|--------------------------------|:--------:|------------------|-----------------------------------------------------------------------|
| `APP_ENV`                      |    ✕     | `development`    | `development`, `test`, or `production`                                |
| `PORT`                         |    ✕     | `8080`           | HTTP port for the Flask app                                           |
| `OPERATING_TIMEZONE`           |    ✕     | `Europe/London`  | For logs/time handling                                                |
| `GCP_PROJECT`                  |    ✕     | –                | Used by some GCP libs when connecting to real GCP                     |
| `DB_PROJECT_ID`                |    ✓     | –                | Spanner project ID                                                    |
| `DB_INSTANCE_ID`               |    ✓     | –                | Spanner instance ID                                                   |
| `DB_ID`                        |    ✓     | –                | Spanner database ID                                                   |
| `SPANNER_EMULATOR_HOST`        |    ✓     | localhost:9010.  | Critical for SQLAlchemy to connect to emulator. In Docker: `db:9010`  |
| `DB_RUN_MIGRATIONS_ON_STARTUP` |    ✕     | `False`          | Run Alembic migrations on startup if set to `True`.                   |
| `DEPLOYMENT_STAGE`             |    ✕     | `LOCAL`          | Deployment stage of the app.                                          |

*Note: In Docker Compose we typically set APP_ENV=development for hot reload.
---

## Scripts & Common Tasks

All tasks are in the `Makefile`.

### Development

```bash
make dev           # Uvicorn dev server with --reload
make serve         # Gunicorn with uvicorn workers (production style)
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
├── my_app/
│   ├── __init__.py            # exposes: app = init_app()
│   ├── app.py                 # FastAPI factory + lifespan (engine init, migrations, dispose)
│   ├── routers.py             # include APIRouters here - Aggregation of all routers
│   ├── error_handlers.py      # global exception handlers → ErrorResponseModel
│   ├── config/
│   │   └── app_config.py      # Pydantic Settings (env-driven) - Env validation
│   ├── database/
│   │   ├── engine.py          # create_engine/sessionmaker, migrations on start fn
│   │   └── models/            # SQLAlchemy models
│   ├── logger/
│   │   └── logger.py          # structured JSON logging
│   └── modules/
│       └── example/           # example router/service/schema
├── migrations/                # Alembic migration scripts
├── alembic.ini                # Alembic config
├── Dockerfile                 # Image: uvicorn (dev) / gunicorn (prod)
├── docker-compose.yml         # Spanner emulator + app
├── Makefile                   # Common commands
├── pyproject.toml             # Poetry, lint, test config
├── .env.template              # Example environment variables
└── tests/                     # Pytest-based test suite
```

---

## Development Workflow Tips

- Use **`make dev`** for hot reload during dev.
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

**Service fails to connect to Spanner Locally**

- Is the emulator running? (`docker ps`)
- Local: `SPANNER_EMULATOR_HOST=localhost:9010`
- Try `gcloud config set auth/disable_credentials true` and `gcloud config set api_endpoint_overrides/spanner http://localhost:9020/`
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

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from my_app.config import app_config
from my_app.database.engine import dispose_engine, init_engine, run_migrations_on_start
from my_app.error_handlers import (
    attach_exception_handlers,
)
from my_app.logger import app_logger
from my_app.routers import init_routes


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan context manager."""
    # Startup tasks
    init_engine(
        pool_size=app_config.cfg.DB_POOL_SIZE,
        max_overflow=10,
        pool_timeout=app_config.cfg.DB_POOL_TIMEOUT,
        pool_recycle=1800,
        pool_pre_ping=True,
        future=True,
    )
    # Apply Migrations on app start if env var DB_RUN_MIGRATIONS_ON_STARTUP is True
    run_migrations_on_start()
    yield
    # Perform shutdown tasks
    dispose_engine()


def init_app() -> FastAPI:
    app = FastAPI(title='My App', version='0.0.1', lifespan=lifespan)

    # CORS (customize as needed)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=['*'],
        allow_credentials=True,
        allow_methods=['*'],
        allow_headers=['*'],
    )

    # Register routes
    init_routes(app)

    # Attach global exception handlers
    attach_exception_handlers(app)

    app_logger.info(f'🔍 DEPLOYMENT_STAGE: {app_config.cfg.DEPLOYMENT_STAGE}')
    return app

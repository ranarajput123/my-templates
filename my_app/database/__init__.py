import pathlib
from collections.abc import Generator

from alembic import command
from alembic.config import Config as AlembicConfig
from dotenv import load_dotenv
from flask import g
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from my_app.config import app_config

load_dotenv()

_app_config = app_config.cfg
db_url = f'spanner+spanner:///projects/{_app_config.DB_PROJECT_ID}/instances/{_app_config.DB_INSTANCE_ID}/databases/{_app_config.DB_ID}'


_engine = create_engine(
    db_url,
    pool_size=_app_config.DB_POOL_SIZE,  # We'll need to change this as per requirement
    max_overflow=10,
    pool_timeout=_app_config.DB_POOL_TIMEOUT,
    pool_recycle=1800,
    pool_pre_ping=True,
    future=True,
)

_SessionLocal = sessionmaker(
    bind=_engine, autoflush=False, autocommit=False, expire_on_commit=False, future=True
)


def run_migrations_on_start():
    if _app_config.DB_RUN_MIGRATIONS_ON_STARTUP:
        here = pathlib.Path(__file__).resolve().parents[2]
        cfg = AlembicConfig(str(here / 'alembic.ini'))
        cfg.set_main_option('sqlalchemy.url', db_url)
        command.upgrade(cfg, 'head')


# For Flask
def get_db() -> Session:
    """Lazily create & cache a request-scoped Session on flask.g."""
    if 'db' not in g:
        g.db = _SessionLocal()
    return g.db


# For FastApi
def get_session() -> Generator[Session]:
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()

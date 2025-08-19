import pathlib
from collections.abc import Generator
from typing import Any

from alembic import command
from alembic.config import Config as AlembicConfig
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from my_app.config import app_config

_engine = None
_SessionLocal: sessionmaker[Session] | None = None


def get_spanner_url() -> str:
    cfg = app_config.cfg
    return (
        f'spanner+spanner:///projects/{cfg.DB_PROJECT_ID}/'
        f'instances/{cfg.DB_INSTANCE_ID}/databases/{cfg.DB_ID}'
    )


def init_engine(**kwargs: Any) -> None:
    global _engine, _SessionLocal
    if _engine is None:
        _engine = create_engine(get_spanner_url(), **kwargs)
        _SessionLocal = sessionmaker(bind=_engine, autoflush=False, autocommit=False, future=True)


def dispose_engine() -> None:
    global _engine
    if _engine:
        _engine.dispose()
        _engine = None


# For injecting session with one transaction per request - Auto commit/rollback after each request
def get_session_tx() -> Generator[Session, None, None]:
    if _SessionLocal is None:
        raise RuntimeError('Database engine not initialized. Call init_engine() first.')
    db = _SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


# For manual session control - You decide when to begin()/commit()/rollback() multiple times
def get_session_manual() -> Generator[Session, None, None]:
    """
    You decide when to begin()/commit()/rollback() multiple times.
    We still guarantee the session closes at the end.
    """
    if _SessionLocal is None:
        raise RuntimeError('Database engine not initialized. Call init_engine() first.')
    db = _SessionLocal()
    try:
        yield db
        # don't auto-commit; caller controls it
    finally:
        # if caller forgot to finish, make sure nothing leaks
        if db.in_transaction():
            db.rollback()
        db.close()


def run_migrations_on_start() -> None:
    if app_config.cfg.DB_RUN_MIGRATIONS_ON_STARTUP:
        here = pathlib.Path(__file__).resolve().parents[2]
        cfg = AlembicConfig(str(here / 'alembic.ini'))
        cfg.set_main_option('sqlalchemy.url', get_spanner_url())
        command.upgrade(cfg, 'head')

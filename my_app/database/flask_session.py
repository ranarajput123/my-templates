from __future__ import annotations

from collections.abc import Callable  # PEP 612
from contextlib import contextmanager
from functools import wraps
from typing import Concatenate

from flask import g
from sqlalchemy.orm import Session

from my_app.database import get_db
from my_app.logger import app_logger


def close_db(e: BaseException | None = None) -> None:
    """
    Teardown handler: close (and best-effort rollback) the request-scoped Session.
    Register this with app.teardown_appcontext(close_db).
    """
    db: Session | None = g.pop('db', None)
    if db is not None:
        if e is not None:
            try:
                db.rollback()
            except Exception:
                # log the rollback failure, but don't mask the original error
                app_logger.error('Rollback failed during app teardown')
        db.close()


# ---------- Decorators ----------


def with_session[**P, R](fn: Callable[Concatenate[Session, P], R]) -> Callable[P, R]:
    """
    Injects a Session as the first argument. No implicit transaction.
    Use @with_transaction for one-transaction-per-route, or `with transaction(db):`
    blocks for multiple transactions in the same request.
    """

    @wraps(fn)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        db = get_db()
        return fn(db, *args, **kwargs)

    return wrapper


def with_transaction[**P, R](fn: Callable[Concatenate[Session, P], R]) -> Callable[P, R]:
    """
    Wraps the entire route in a single transaction.
    Commits on success; rolls back on exception.
    """

    @wraps(fn)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        db = get_db()
        # db.begin() returns a context manager that commits/rolls back appropriately
        with db.begin():
            return fn(db, *args, **kwargs)

    return wrapper


# ---------- Context manager for ad-hoc transactions ----------


@contextmanager
def transaction(db: Session):
    """
    Open a transaction block you control. Useful for multiple independent
    transactions in a single request. Commits on __exit__; rolls back on error.
    """
    with db.begin():
        yield

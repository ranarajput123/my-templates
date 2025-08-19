from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Any, cast

from sqlalchemy import delete as sql_delete
from sqlalchemy import func, select
from sqlalchemy import inspect as sa_inspect
from sqlalchemy import update as sql_update
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import InstrumentedAttribute
from sqlalchemy.sql import ColumnElement

from my_app.database.models.base import BaseModel

Pred = ColumnElement[bool]


class Repository[ModelT: BaseModel]:
    def __init__(self, session: Session, model: type[ModelT]):
        self.s = session
        self.model = model

    def get(self, identity: Mapping[str, Any] | Any) -> ModelT | None:
        mapper = sa_inspect(self.model)

        if len(mapper.primary_key) == 1 and not isinstance(identity, Mapping):
            return self.s.get(self.model, identity)

        if isinstance(identity, Mapping):
            identity_map = cast(Mapping[str, Any], identity)

            conditions: list[ColumnElement[bool]] = []
            for k, v in identity_map.items():
                col = cast(InstrumentedAttribute[Any], getattr(self.model, k))
                condition = cast(ColumnElement[bool], col == v)
                conditions.append(condition)

            stmt = select(self.model).where(*conditions).limit(1)
            return self.s.scalars(stmt).first()
        # else
        raise TypeError('For composite primary keys, pass a Mapping[str, Any].')

    def find_one(self, *predicates: Pred) -> ModelT | None:
        stmt = select(self.model)
        if predicates:
            stmt = stmt.where(*predicates)  # implicit AND
        return self.s.scalars(stmt.limit(1)).first()

    def find_many(
        self,
        *predicates: Pred,
        order_by: Sequence[ColumnElement[Any]] | None = None,
        limit: int | None = None,
        offset: int | None = None,
    ) -> list[ModelT]:
        stmt = select(self.model)
        if predicates:
            stmt = stmt.where(*predicates)
        if order_by:
            stmt = stmt.order_by(*order_by)
        if limit is not None:
            stmt = stmt.limit(limit)
        if offset is not None:
            stmt = stmt.offset(offset)
        return list(self.s.scalars(stmt))

    def find_many_with_count(
        self,
        *predicates: Pred,
        order_by: Sequence[ColumnElement[Any]] | None = None,
        limit: int | None = None,
        offset: int | None = None,
    ) -> tuple[list[ModelT], int]:
        rows = self.find_many(*predicates, order_by=order_by, limit=limit, offset=offset)
        count_stmt = select(func.count()).select_from(self.model)
        if predicates:
            count_stmt = count_stmt.where(*predicates)
        total = int(self.s.scalar(count_stmt) or 0)
        return rows, total

    def create(self, **data: Any) -> ModelT:
        obj = self.model(**data)
        self.s.add(obj)
        self.s.flush()
        return obj  # caller commits

    def update(self, values: dict[str, Any], *predicates: Pred) -> int:
        stmt = sql_update(self.model)
        if predicates:
            stmt = stmt.where(*predicates)
        result = self.s.execute(stmt.values(**values))
        return int(result.rowcount or 0)

    def delete(self, *predicates: Pred) -> int:
        stmt = sql_delete(self.model)
        if predicates:
            stmt = stmt.where(*predicates)
        result = self.s.execute(stmt)
        return int(result.rowcount or 0)

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from my_app.common.utilities.http_utilities import (
    APIResponseModel,
    AppHttpException,
    ErrorResponseModel,
)
from my_app.database.engine import get_session_tx
from my_app.modules.example.schema import ExampleCreate, ExampleOut
from my_app.modules.example.service import ExampleService

example_router = APIRouter(prefix='/example', tags=['Example'])


@example_router.post('')
def create_example(
    dto: ExampleCreate, db: Annotated[Session, Depends(get_session_tx)]
) -> APIResponseModel[ExampleOut]:
    out: ExampleOut = ExampleService(db).create_example(dto)
    return APIResponseModel[ExampleOut](data=out, message='Example created successfully')


@example_router.get('/{id}')
def get_example(
    id: str, db: Annotated[Session, Depends(get_session_tx)]
) -> APIResponseModel[ExampleOut]:
    svc = ExampleService(db)
    out = svc.get_example_by_id(id)
    if out is None:
        raise AppHttpException(
            ErrorResponseModel(
                status_code=404,
                message='Example not found',
                errors='Example with given ID does not exist',
            )
        )
    return APIResponseModel[ExampleOut](data=out, message='Example retrieved successfully')


@example_router.get('')
def get_examples(
    db: Annotated[Session, Depends(get_session_tx)],
) -> APIResponseModel[list[ExampleOut]]:
    svc = ExampleService(db)
    out = svc.get_examples()
    return APIResponseModel[list[ExampleOut]](data=out, message='Examples retrieved successfully')

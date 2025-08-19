from __future__ import annotations

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from my_app.common.utilities.http_utilities import AppHttpException, ErrorResponseModel
from my_app.logger import app_logger


async def on_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    raw = exc.errors()  # no kwargs — compatible across versions
    filtered = [{k: v for k, v in e.items() if k not in {'url', 'input', 'ctx'}} for e in raw]
    app_logger.error('Validation error', path=str(request.url), errors=filtered)
    model = ErrorResponseModel(status_code=422, message='Validation Error', errors=filtered)
    return JSONResponse(status_code=422, content=model.model_dump())


async def on_http_exception(request: Request, exc: HTTPException):
    app_logger.error(
        'HTTPException',
        path=str(request.url),
        status_code=exc.status_code,
        detail=exc.detail,
    )
    model = ErrorResponseModel(
        status_code=exc.status_code,
        message=exc.detail if exc.detail else 'HTTP Error',
        errors=[exc.detail] if exc.detail else None,
    )
    return JSONResponse(status_code=exc.status_code, content=model.model_dump())


async def on_starlette_http_exception(request: Request, exc: StarletteHTTPException):
    app_logger.error(
        'StarletteHTTPException',
        path=str(request.url),
        status_code=exc.status_code,
        detail=exc.detail,
    )
    model = ErrorResponseModel(
        status_code=exc.status_code,
        message=str(exc.detail) if exc.detail else 'HTTP Error',
        errors=[str(exc.detail)] if exc.detail else None,
    )
    return JSONResponse(status_code=exc.status_code, content=model.model_dump())


async def on_app_http_exception(request: Request, exc: AppHttpException):
    model = exc.to_model()
    app_logger.error(path=str(request.url), **model.model_dump(), exception_type='AppHttpException')
    return JSONResponse(status_code=model.status_code, content=model.model_dump())


async def on_unhandled_exception(request: Request, exc: Exception):
    app_logger.error(
        'Unhandled exception',
        path=str(request.url),
        exception=str(exc),
        exception_type='Unhandled exception',
    )
    model = ErrorResponseModel(status_code=500, message='Server Error', errors=[str(exc)])
    return JSONResponse(status_code=500, content=model.model_dump())


def attach_exception_handlers(app: FastAPI) -> None:
    app.exception_handler(RequestValidationError)(on_validation_error)
    app.exception_handler(HTTPException)(on_http_exception)
    app.exception_handler(StarletteHTTPException)(on_starlette_http_exception)
    app.exception_handler(AppHttpException)(on_app_http_exception)
    app.exception_handler(Exception)(on_unhandled_exception)

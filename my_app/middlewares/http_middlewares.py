from flask import Flask, Response, jsonify, request
from flask.typing import ResponseReturnValue
from pydantic_core import ValidationError as PydanticCoreValidationError
from werkzeug.exceptions import HTTPException

from my_app.common.utilities.http_utilities import AppHttpException, ErrorResponseModel
from my_app.logger import app_logger


def before_req():
    skip_paths = ['/docs', '/openapi.json', '/apidoc', '/redoc', '/swagger', '/static']
    if any(request.path.startswith(p) for p in skip_paths):
        return
    if request.method in ('POST', 'PUT', 'PATCH'):
        # Enforce application/json if missing
        if not request.content_type:
            request.environ['CONTENT_TYPE'] = 'application/json'
    app_logger.log_request(request)


def before_res(response: Response):
    app_logger.log_response(request, response)
    return response


def handle_err(e: Exception) -> ResponseReturnValue:
    app_logger.log_exception(request, e)

    if e.__class__.__name__ == 'UnsupportedMediaType':
        return (
            jsonify(
                AppHttpException(
                    ErrorResponseModel(
                        status_code=415,
                        message='Content-Type must be application/json',
                    )
                ).to_dict()
            ),
            415,
        )

    if isinstance(e, PydanticCoreValidationError):
        filtered = e.errors(include_url=False, include_context=False, include_input=False)
        return jsonify(
            AppHttpException(
                ErrorResponseModel(
                    status_code=422, message='Validation Error (Pydantic)', errors=filtered
                )
            ).to_dict()
        ), 422

    if isinstance(e, ValueError) and 'Validation error' in str(e):
        return jsonify(
            AppHttpException(
                ErrorResponseModel(status_code=422, message='Validation Error', errors=[str(e)])
            ).to_dict()
        ), 422

    if isinstance(e, HTTPException):
        status_code: int = e.code or 500
        description: str = e.description or 'HTTP Error'
        return jsonify(
            AppHttpException(
                ErrorResponseModel(status_code=status_code, message=description, errors=[str(e)])
            ).to_dict()
        ), status_code

    if isinstance(e, AppHttpException):
        return jsonify(e.to_dict()), e.error_response.status_code

    return jsonify(
        AppHttpException(
            ErrorResponseModel(status_code=500, message='Server Error', errors=[str(e)])
        ).to_dict()
    ), 500


def register_app_middlewares(app: Flask):
    app.before_request(before_req)
    app.after_request(before_res)
    app.register_error_handler(Exception, handle_err)

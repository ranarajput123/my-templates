from typing import Any

from flask import Request, Response
from pydantic import ValidationError
from spectree import SpecTree

from my_app.common.utilities.http_utilities import ErrorResponseModel


def _before_hook(req: Request, res: Response, err: ValidationError, instance: Any):
    """Customize Spectree error model by stripping out the 'url' field."""
    if err and res and res.is_json:
        original_body = res.get_json()

        for error in original_body:
            error.pop('url', None)

        error_response = ErrorResponseModel(
            status_code=400, message='Validation Error', errors=original_body
        )

        res.set_data(error_response.model_dump_json())
        res.status_code = 400
        res.mimetype = 'application/json'


openapi_spec = SpecTree(
    'flask',
    title='Florist',
    path='docs',
    filename='openapi.json',
    openapi_version='3.1.0',
    before=_before_hook,
    validation_error_status=400,
    servers=[
        {'url': 'http://localhost:8080', 'description': 'Local development'},
        {'url': 'https://api.stagingexample.com', 'description': 'Staging server'},
        {'url': 'https://api.example.com', 'description': 'Production server'},
    ],
)

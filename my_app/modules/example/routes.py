from __future__ import annotations

from flask import Blueprint, jsonify, request
from spectree import Response
from sqlalchemy.orm import Session
from werkzeug.exceptions import NotFound

from my_app.common.utilities.http_utilities import APIResponseModel
from my_app.database.flask_session import with_transaction
from my_app.modules.example.schema import ExampleCreate, ExampleOut
from my_app.modules.example.service import ExampleService
from my_app.spectree_config import openapi_spec

example_bp = Blueprint('example', __name__, url_prefix='/example')


@example_bp.post('')
@with_transaction
@openapi_spec.validate(json=ExampleCreate, resp=Response(HTTP_201=APIResponseModel[ExampleOut]))  # type: ignore
def create_example(db: Session):
    dto = ExampleCreate.model_validate(request.get_json(force=True))
    out: ExampleOut = ExampleService(db).create_example(dto)
    return jsonify(
        APIResponseModel[ExampleOut](data=out, message='Example created successfully')
    ), 201


@example_bp.get('/<id>')
@with_transaction
@openapi_spec.validate(  # type: ignore
    resp=Response(HTTP_200=APIResponseModel[ExampleOut]),
    path_parameter_descriptions={'id': 'Resource ID (UUID string)'},
)
def get_example(db: Session, id: str):
    svc = ExampleService(db)
    out = svc.get_example_by_id(id)
    if out is None:
        raise NotFound('Example not found')
    return jsonify(
        APIResponseModel[ExampleOut](data=out, message='Example retrieved successfully')
    ), 200


@example_bp.get('')
@with_transaction
@openapi_spec.validate(resp=Response(HTTP_200=APIResponseModel[list[ExampleOut]]))  # type: ignore
def get_examples(db: Session):
    svc = ExampleService(db)
    out = svc.get_examples()
    return jsonify(
        APIResponseModel[list[ExampleOut]](data=out, message='Examples retrieved successfully')
    ), 200

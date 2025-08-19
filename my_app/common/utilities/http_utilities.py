from typing import Any

from pydantic import BaseModel


class APIResponseModel[T](BaseModel):
    data: T
    message: str


class ErrorResponseModel(BaseModel):
    status_code: int
    message: str
    errors: str | list[Any] | dict[str, Any] | None = None


class AppHttpException(Exception):
    def __init__(self, error_response: ErrorResponseModel):
        self.error_response = error_response

    def to_dict(self) -> dict[str, Any]:
        return self.error_response.model_dump()

    def to_model(self) -> ErrorResponseModel:
        return self.error_response

    def __repr__(self) -> str:
        return (
            f'ErrorException('
            f'message={self.error_response.message}, '
            f'code={self.error_response.status_code}, '
            f'errors={str(self.error_response.errors)})'
        )

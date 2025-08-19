from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, TypeVar

import requests
from common.utilities.http_utilities import (
    APIResponseModel,
    AppHttpException,
    ErrorResponseModel,
)

T = TypeVar('T')


@dataclass
class RequestConfig[T]:
    endpoint: str
    response_model: Callable[[Any], T]
    data: dict[str, Any] | None = None
    params: dict[str, Any] | None = None
    headers: dict[str, str] | None = None
    override_base_url: str | None = None


class BaseHTTPClient:
    base_url: str
    client_name: str
    headers: dict[str, str] = {'Content-Type': 'application/json'}
    authenticate_fn: Callable[[dict[str, str]], dict[str, str]] | None = None

    def __init__(
        self,
        base_url: str,
        client_name: str,
        default_headers: dict[str, str] | None = None,
    ):
        self.base_url = base_url
        self.client_name = client_name
        self.session = requests.Session()

        if default_headers is not None:
            self.headers = default_headers

    def request(self, method: str, cfg: RequestConfig[T]) -> APIResponseModel[T]:
        base_url = cfg.override_base_url if cfg.override_base_url else self.base_url
        url = f'{base_url.rstrip("/")}/{cfg.endpoint.lstrip("/")}'

        # Merge Specific method headers with default headers
        headers = {**self.headers, **(cfg.headers or {})}

        # Apply authentication if implemented in child class
        if self.authenticate_fn:
            headers = self.authenticate_fn(headers)

        resp = self.session.request(
            method=method,
            url=url,
            json=cfg.data,
            params=cfg.params,
            headers=headers,
            timeout=20,
        )

        try:
            resp.raise_for_status()
        except requests.HTTPError as e:
            raise AppHttpException(
                ErrorResponseModel(status_code=resp.status_code, message='Request Failed')
            ) from e

        raw = resp.json()

        parsed: T = cfg.response_model(raw)
        return APIResponseModel[T](
            data=parsed,
            message='Request was successful',
        )

    def get(
        self,
        request_config: RequestConfig[T],
    ) -> APIResponseModel[T]:
        return self.request('GET', request_config)

    def post(
        self,
        request_config: RequestConfig[T],
    ) -> APIResponseModel[T]:
        return self.request('POST', request_config)

    def put(
        self,
        request_config: RequestConfig[T],
    ) -> APIResponseModel[T]:
        return self.request('PUT', request_config)

    def delete(
        self,
        request_config: RequestConfig[T],
    ) -> APIResponseModel[T]:
        return self.request('DELETE', request_config)

    def patch(
        self,
        request_config: RequestConfig[T],
    ) -> APIResponseModel[T]:
        return self.request('PATCH', request_config)

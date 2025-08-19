import time
from collections.abc import Awaitable, Callable

from fastapi import Request, Response

from my_app import app
from my_app.logger import app_logger


@app.middleware('http')
async def RequestResponseLoggerMiddleware(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
):
    skip_paths = ['/docs', '/openapi.json', '/apidoc', '/redoc', '/swagger', '/static']
    if any(request.url.path.startswith(p) for p in skip_paths):
        return await call_next(request)

    app_logger.info(
        f'→ {request.method} {request.url.path}',
        query=dict(request.query_params),
        headers={'user-agent': request.headers.get('user-agent')},
    )

    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = int((time.perf_counter() - start) * 1000)

    app_logger.info(
        f'← {request.method} {request.url.path}',
        status=response.status_code,
        elapsed_ms=elapsed_ms,
    )

    return response

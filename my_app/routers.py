from fastapi import FastAPI

from my_app.modules.example import example_router


def init_routes(app: FastAPI) -> None:
    """Initialize application routes."""

    app.include_router(example_router)

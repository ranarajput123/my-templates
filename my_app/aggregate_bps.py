from flask import Flask

from my_app.modules import example_bp


def init_routes(app: Flask):
    """Initialize application routes."""
    app.register_blueprint(example_bp)

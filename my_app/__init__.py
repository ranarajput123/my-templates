from flask import Flask

from my_app.aggregate_bps import init_routes
from my_app.common.utilities.json_encoder import PydanticJSONProvider
from my_app.config import app_config
from my_app.database import run_migrations_on_start
from my_app.database.flask_session import close_db
from my_app.logger import app_logger
from my_app.middlewares.http_middlewares import register_app_middlewares
from my_app.spectree_config import openapi_spec


def init_app() -> Flask:
    app = Flask(__name__)

    # Apply Migrations on app start if env var DB_RUN_MIGRATIONS_ON_STARTUP is True
    run_migrations_on_start()

    app_logger.info(f'🔍 DEPLOYMENT_STAGE: {app_config.cfg.DEPLOYMENT_STAGE}')
    # Register Spectree
    openapi_spec.register(app)

    app.json_provider_class = PydanticJSONProvider
    app.json = app.json_provider_class(app)

    # Register middlewares
    register_app_middlewares(app)

    # Register BPs
    init_routes(app)

    # Close every db session after request context is done
    app.teardown_appcontext(close_db)

    return app

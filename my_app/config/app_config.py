import os
from typing import Any

from pydantic_settings import BaseSettings, SettingsConfigDict

from my_app.common.typings.enums import DEPLOYMENT_STAGE_ENUM


class _AppConfig(BaseSettings):
    model_config = SettingsConfigDict(
        env_file='.env',
        case_sensitive=True,
    )
    APP_ENV: str = 'production'
    LOG_LEVEL: str = 'INFO'
    DEPLOYMENT_STAGE: DEPLOYMENT_STAGE_ENUM = DEPLOYMENT_STAGE_ENUM.LOCAL
    PORT: int = 5000
    GCP_PROJECT_ID: str
    #  Database
    DB_PROJECT_ID: str
    DB_INSTANCE_ID: str
    DB_ID: str
    DB_POOL_SIZE: int = 5
    DB_POOL_TIMEOUT: int = 180
    DB_RUN_MIGRATIONS_ON_STARTUP: bool
    # Emulator
    SPANNER_EMULATOR_HOST: str | None

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)


# For test environment
_test_cfg: _AppConfig = _AppConfig(
    APP_ENV='development',
    LOG_LEVEL='INFO',
    PORT=5001,
    GCP_PROJECT_ID='test-project',
    DB_PROJECT_ID='test-db-project',
    DB_INSTANCE_ID='test-db-instance',
    DB_ID='test-db',
    DB_RUN_MIGRATIONS_ON_STARTUP=True,
    SPANNER_EMULATOR_HOST='localhost:9010',
)

# Instantiate the configuration - Singleton pattern
cfg: _AppConfig = (
    _test_cfg if os.environ.get('DEPLOYMENT_STAGE') == DEPLOYMENT_STAGE_ENUM.TEST else _AppConfig()
)

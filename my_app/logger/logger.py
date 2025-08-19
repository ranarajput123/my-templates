import json
import logging
import sys
from typing import Any

from my_app.config import app_config

PROJECT_ID = app_config.cfg.GCP_PROJECT_ID


class GCPJsonFormatter(logging.Formatter):
    """Emit logs as JSON that Cloud Logging understands."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            'severity': record.levelname,
            'message': record.getMessage(),
            'logger': record.name,
            'time': self.formatTime(record, datefmt='%Y-%m-%dT%H:%M:%S%z'),
        }

        if hasattr(record, 'meta') and isinstance(record.meta, dict):  # type: ignore
            payload.update(record.meta)  # type: ignore

        # Include exception info
        if record.exc_info:
            payload['stack_trace'] = self.formatException(record.exc_info)

        return json.dumps(payload, ensure_ascii=False)


def _configure_root_logger(level: int = logging.INFO) -> logging.Logger:
    logger = logging.getLogger('app_logger')
    logger.setLevel(level)
    if not any(isinstance(h, logging.StreamHandler) for h in logger.handlers):
        handler = logging.StreamHandler(sys.stdout)
        handler.setLevel(level)
        handler.setFormatter(GCPJsonFormatter())
        logger.addHandler(handler)
    logger.propagate = False
    return logger


class Logger:
    def __init__(self, level: int | None = None):
        self.logger = _configure_root_logger(level or _level_from_env())

    def info(self, message: str, **meta: Any):
        self.logger.info(message, extra={'meta': meta})

    def warning(self, message: str, **meta: Any):
        self.logger.warning(message, extra={'meta': meta})

    def error(self, message: str, **meta: Any):
        self.logger.error(message, extra={'meta': meta})

    def debug(self, message: str, **meta: Any):
        self.logger.debug(message, extra={'meta': meta})


def _level_from_env() -> int:
    level = app_config.cfg.LOG_LEVEL.upper()
    return {
        'DEBUG': logging.DEBUG,
        'INFO': logging.INFO,
        'WARNING': logging.WARNING,
        'ERROR': logging.ERROR,
        'CRITICAL': logging.CRITICAL,
    }.get(level, logging.INFO)


app_logger = Logger()

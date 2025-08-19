from logging.config import fileConfig
from typing import Any, Iterable, List, Optional, Union

from sqlalchemy import LargeBinary, engine_from_config
from sqlalchemy import pool

from alembic import context
from alembic.runtime.migration import MigrationContext
from sqlalchemy.types import TypeEngine, String 
from alembic.runtime.migration import MigrationContext
from my_app.database.models import BaseModel
from alembic.ddl.impl import DefaultImpl
from alembic.operations.ops import MigrationScript

from my_app.config import app_config
from my_app.logger.logger import app_logger

SPANNER_STRING_MAX = 2_621_440     # Spanner's sentinel for STRING(MAX)
SPANNER_BYTES_MAX  = 10_485_760    # Spanner's sentinel for BYTES(MAX)

# Ignoring cloud spanner harmless warning
import warnings
warnings.filterwarnings(
    "ignore",
    message="This method is non-operational as a transaction has not been started.",
    category=UserWarning,
    module="google.cloud.sqlalchemy_spanner.sqlalchemy_spanner",
)

class AlembicSpannerImpl(DefaultImpl):
    __dialect__ = "spanner+spanner"
   
# Our helpers for devEx 
def process_revision_directives(
    context: MigrationContext,
    revision: Union[str, Iterable[Optional[str]], Iterable[str]],
    directives: List[MigrationScript],
) -> None:
    """Prevent empty autogen revisions."""
    if directives:
        script = directives[0]
        if script.upgrade_ops and script.upgrade_ops.is_empty():
            directives[:] = []  # drop the revision
            app_logger.info("✅ No schema changes detected; skipping migration file.")
            
def spanner_compare_type(
    _context: Any,
    _inspected_column: Any,
    _metadata_column: Any,
    inspected_type: TypeEngine[Any],
    metadata_type: TypeEngine[Any],
) -> Optional[bool]:
    # Treat String(None) (models) as equal to String(MAX) (reflection)
    if isinstance(inspected_type, String) and isinstance(metadata_type, String):
        insp_len = getattr(inspected_type, "length", None)
        meta_len = getattr(metadata_type, "length", None)
        if (insp_len in (None, SPANNER_STRING_MAX)) and (meta_len in (None, SPANNER_STRING_MAX)):
            return False  # no diff
        return None       # let Alembic decide otherwise

    # Same for BYTES(MAX)
    if isinstance(inspected_type, LargeBinary) and isinstance(metadata_type, LargeBinary):
        insp_len = getattr(inspected_type, "length", None)
        meta_len = getattr(metadata_type, "length", None)
        if (insp_len in (None, SPANNER_BYTES_MAX)) and (meta_len in (None, SPANNER_BYTES_MAX)):
            return False
        return None

    return None  # everything else, use default logic


# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config
cfg = app_config.cfg
db_url = f"spanner+spanner:///projects/{cfg.DB_PROJECT_ID}/instances/{cfg.DB_INSTANCE_ID}/databases/{cfg.DB_ID}"
config.set_main_option("sqlalchemy.url", db_url)

if config.config_file_name:
    try:
        fileConfig(config.config_file_name, disable_existing_loggers=False)
    except KeyError:
        app_logger.warning(
            "No logging sections in alembic.ini; skipping fileConfig()"
        )

target_metadata = BaseModel.metadata

def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata, # type: ignore
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=spanner_compare_type, 
        version_table_pk=False,
        compare_server_default=True,
        transactional_ddl=False,
        process_revision_directives=process_revision_directives,

        
    )
    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
        future=True,
    )
    with connectable.connect() as connection:
        connection = connection.execution_options(isolation_level="AUTOCOMMIT")
        context.configure(
            connection=connection,
            target_metadata=target_metadata, # type: ignore
            version_table_pk=False,
            compare_type=spanner_compare_type, 
            compare_server_default=True,
            transactional_ddl=False,
            process_revision_directives=process_revision_directives,

        )
        with context.begin_transaction():
            context.run_migrations()

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
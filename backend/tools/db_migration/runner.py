import enum
import time
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime

import sqlalchemy as sa

from models.base import BaseModel

from . import progress, schema
from .checks import preflight
from .mariadb_limits import unfit_for_mariadb
from .transfer import copy_tables, verify_tables

CONNECT_ATTEMPTS = 30
CONNECT_WAIT_SECONDS = 2.0
LOGIN_REJECTED = ("access denied", "authentication failed", "does not exist")


class Outcome(enum.Enum):
    MIGRATED = enum.auto()
    ALREADY_MIGRATED = enum.auto()


class MigrationRefused(Exception):
    def __init__(self, problems: list[str]) -> None:
        super().__init__("; ".join(problems))
        self.problems = problems


@contextmanager
def read_only(source: sa.Engine) -> Iterator[sa.Connection]:
    if schema.is_postgresql(source):
        with _connect(source).execution_options(
            isolation_level="REPEATABLE READ", postgresql_readonly=True
        ) as conn:
            yield conn
        return
    with _connect(source).execution_options(isolation_level="AUTOCOMMIT") as conn:
        conn.exec_driver_sql("START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY")
        try:
            yield conn
        finally:
            conn.exec_driver_sql("ROLLBACK")


def _connect(engine: sa.Engine) -> sa.Connection:
    for attempt in range(1, CONNECT_ATTEMPTS):
        try:
            return engine.connect()
        except sa.exc.OperationalError as exc:
            reason = str(exc.orig).partition("\n")[0]
            if any(sign in reason.lower() for sign in LOGIN_REJECTED):
                raise
            progress.info(
                f"Cannot connect to {engine.url.host}:{engine.url.port} yet "
                f"({attempt}/{CONNECT_ATTEMPTS}): {reason}"
            )
            time.sleep(CONNECT_WAIT_SECONDS)
    return engine.connect()


def _already_migrated(conn: sa.Connection) -> bool:
    if not sa.inspect(conn).has_table("alembic_version"):
        return False
    return bool(sa.inspect(conn).get_table_comment("alembic_version")["text"])


def _holds_data(conn: sa.Connection) -> bool:
    tables = BaseModel.metadata.tables
    return any(
        conn.scalar(sa.select(sa.exists().select_from(tables[name])))
        for name in ("users", "platforms", "roms")
    )


def migrate(source: sa.Engine, target: sa.Engine, *, strip: bool = False) -> Outcome:
    name = schema.engine_name(target)
    with target.connect() as conn:
        if _already_migrated(conn):
            return Outcome.ALREADY_MIGRATED
        if schema.database_revision(conn) != schema.code_revision():
            raise MigrationRefused([f"{name} has no current schema yet"])
        if _holds_data(conn):
            raise MigrationRefused(
                [f"{name} already holds users or games, and they are never overwritten"]
            )

    postgresql = schema.is_postgresql(target)
    with read_only(source) as src, target.begin() as dst:
        if postgresql:
            dst.exec_driver_sql("SET LOCAL TIME ZONE 'UTC'")
        _warn_about_source(src)
        progress.info("Step 1 of 3: checking the source")
        if problems := preflight(src, strip=strip) or (
            [] if postgresql else unfit_for_mariadb(src, dst)
        ):
            raise MigrationRefused(problems)
        progress.info("Step 2 of 3: copying")
        copy_tables(src, dst, strip=strip)
        progress.info("Step 3 of 3: verifying every row, with times to the second")
        if problems := verify_tables(src, dst, strip=strip):
            raise MigrationRefused(problems)
        if postgresql:
            dst.exec_driver_sql(
                f"COMMENT ON TABLE alembic_version IS '{_completion_marker()}'"
            )

    _finish(target)
    return Outcome.MIGRATED


def _completion_marker() -> str:
    return f"Migrated by RomM on {datetime.now(UTC):%Y-%m-%d %H:%M} UTC"


def _finish(target: sa.Engine) -> None:
    with target.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
        if schema.is_postgresql(target):
            conn.exec_driver_sql("VACUUM ANALYZE")
            return
        names = ", ".join(f"`{t.name}`" for t in schema.all_tables())
        conn.exec_driver_sql(f"ANALYZE TABLE {names}").close()
        conn.exec_driver_sql(
            f"ALTER TABLE alembic_version COMMENT = '{_completion_marker()}'"
        )


def _warn_about_source(source: sa.Connection) -> None:
    if schema.is_postgresql(source):
        others = source.scalar(
            sa.text(
                "SELECT COUNT(*) FROM pg_stat_activity WHERE datname = current_database() "
                "AND pid <> pg_backend_pid() AND backend_type = 'client backend'"
            )
        )
    else:
        offset = source.scalar(sa.text("SELECT TIMEDIFF(NOW(), UTC_TIMESTAMP())"))
        if offset:
            progress.warn(
                f"The source server is {offset} from UTC, so some stored times may move by that much"
            )
        others = source.scalar(
            sa.text(
                "SELECT COUNT(*) FROM information_schema.processlist "
                "WHERE db = DATABASE() AND id <> CONNECTION_ID()"
            )
        )
    if others:
        progress.warn(
            f"{others} other connections use the source. If RomM still runs on it, "
            "changes made from now on will not be copied"
        )

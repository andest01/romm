from typing import Any

import sqlalchemy as sa
from __version__ import __version__

from models.base import BaseModel

from . import progress, schema
from .values import has_nul

CHUNK = 500


def preflight(source: sa.Connection, *, strip: bool) -> list[str]:
    revision, needed = schema.database_revision(source), schema.code_revision()
    if revision is None:
        return [
            "The source holds no RomM database: check MIGRATE_FROM_DB_NAME and MIGRATE_FROM_DB_HOST"
        ]
    if revision != needed:
        return [_wrong_revision(source, revision, needed)]
    if missing := _missing_tables(source):
        return missing

    problems = _columns_left_behind(source)
    bar = progress.Progress("check", count_rows(source, schema.copied_tables()))
    for table in schema.copied_tables():
        problems += _orphans(source, table)
        problems += _bad_values(source, table, bar, strip=strip)
    return problems


def _wrong_revision(source: sa.Connection, revision: str, needed: str) -> str:
    behind = schema.migrations_behind(revision)
    if behind is None:
        return (
            f"The source database is at revision {revision}, which RomM {__version__} does not "
            "know. It comes from a newer release or a fork: migrate with that version or newer"
        )
    return (
        f"The source database is {behind} migrations behind ({revision}, needs {needed}). "
        f"Back up first, then start RomM {__version__} once on {schema.engine_name(source)}, "
        "which upgrades it in place, then migrate"
    )


def _missing_tables(source: sa.Connection) -> list[str]:
    present = set(sa.inspect(source).get_table_names())
    return [
        f"{table.name}: the table is missing from the source"
        for table in schema.all_tables()
        if table.name not in present
    ]


def count_rows(conn: sa.Connection, tables: list[sa.Table]) -> dict[str, int]:
    return {
        t.name: conn.scalar(sa.select(sa.func.count()).select_from(t)) or 0
        for t in tables
    }


def _columns_left_behind(source: sa.Connection) -> list[str]:
    inspector = sa.inspect(source)
    known = {t.name for t in BaseModel.metadata.sorted_tables} | {"alembic_version"}
    if extra := sorted(set(inspector.get_table_names()) - known):
        progress.warn(
            f"Tables RomM does not use will not be copied: {', '.join(extra)}"
        )

    problems = []
    for table in schema.all_tables():
        unmapped = {c["name"] for c in inspector.get_columns(table.name)} - {
            c.name for c in table.columns
        }
        unmapped = {name for name in unmapped if not name.startswith("generated_")}
        if unmapped:
            problems.append(
                f"{table.name}: columns RomM does not know would be lost: {sorted(unmapped)}"
            )
    return problems


def _orphans(source: sa.Connection, table: sa.Table) -> list[str]:
    problems = []
    for fk in table.foreign_keys:
        child, parent = fk.parent, fk.column.table.alias("parent")
        orphans = source.scalar(
            sa.select(sa.func.count())
            .select_from(table.outerjoin(parent, child == parent.c[fk.column.name]))
            .where(child.isnot(None), parent.c[fk.column.name].is_(None))
        )
        if orphans:
            problems.append(
                f"{table.name}.{child.name}: {orphans} rows point at nothing"
            )
    return problems


def _too_long(column: sa.Column[Any], value: Any) -> bool:
    kind = column.type
    if not isinstance(kind, sa.String) or isinstance(kind, sa.Enum) or not kind.length:
        return False
    return isinstance(value, str) and len(value) > kind.length


def _bad_values(
    source: sa.Connection, table: sa.Table, bar: progress.Progress, *, strip: bool
) -> list[str]:
    columns = list(table.columns)
    key = list(table.primary_key)[0]
    nul_ids: list[Any] = []
    long_ids: list[Any] = []
    statement = sa.select(*columns).execution_options(yield_per=CHUNK)
    try:
        with source.execute(statement) as result:
            for rows in result.partitions(CHUNK):
                for row in rows:
                    if not strip and any(has_nul(v) for v in row):
                        nul_ids.append(row._mapping[key])
                    if any(_too_long(c, v) for c, v in zip(columns, row, strict=True)):
                        long_ids.append(row._mapping[key])
                bar.advance(table.name, len(rows))
    except (LookupError, ValueError, TypeError) as exc:
        return [f"{table.name}: a row cannot be read ({type(exc).__name__}: {exc})"]

    problems = []
    if nul_ids:
        problems.append(
            f"{table.name}: NUL characters, which PostgreSQL rejects, in {len(nul_ids)} rows "
            f"(ids {nul_ids[:5]}). Set MIGRATE_STRIP_NUL=true to remove them while copying"
        )
    if long_ids:
        problems.append(
            f"{table.name}: values too long for their column in {len(long_ids)} rows (ids {long_ids[:5]})"
        )
    return problems

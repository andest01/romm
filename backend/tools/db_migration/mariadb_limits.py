from typing import Any

import sqlalchemy as sa

from . import schema
from .checks import CHUNK

KEYS = "migrate_keys"
EXAMPLES = 5


def unfit_for_mariadb(source: sa.Connection, target: sa.Connection) -> list[str]:
    return _text_too_big(source, target) + _keys_that_collide(source, target)


def _text_too_big(source: sa.Connection, target: sa.Connection) -> list[str]:
    limits = {
        (table, column): limit
        for table, column, limit in target.exec_driver_sql(
            "SELECT table_name, column_name, character_octet_length "
            "FROM information_schema.columns WHERE table_schema = DATABASE() "
            "AND data_type IN ('tinytext', 'text', 'mediumtext')"
        )
    }
    problems = []
    for table in schema.copied_tables():
        key = list(table.primary_key)[0]
        for column in table.columns:
            limit = limits.get((table.name, column.name))
            if limit is None or isinstance(column.type, sa.JSON):
                continue
            ids = source.scalars(
                sa.select(key).where(sa.func.octet_length(column) > limit)
            ).all()
            if ids:
                problems.append(
                    f"{table.name}.{column.name}: more than {limit:,} bytes of text, which "
                    f"{schema.engine_name(target)} cannot hold, in {len(ids)} rows "
                    f"(ids {ids[:EXAMPLES]})"
                )
    return problems


def _unique_text_keys(target: sa.Connection, table: sa.Table) -> list[list[str]]:
    inspector = sa.inspect(target)
    found = [inspector.get_pk_constraint(table.name)["constrained_columns"]]
    found += [u["column_names"] for u in inspector.get_unique_constraints(table.name)]
    found += [
        [name for name in index["column_names"] if name]
        for index in inspector.get_indexes(table.name)
        if index["unique"]
    ]
    stored = {c.name: c for c in schema.stored_columns(target, table)}
    return [
        list(names)
        for names in dict.fromkeys(tuple(names) for names in found)
        if all(name in stored for name in names)
        and any(_is_free_text(stored[name]) for name in names)
    ]


def _is_free_text(column: sa.Column[Any]) -> bool:
    return isinstance(column.type, sa.String) and not isinstance(column.type, sa.Enum)


def _keys_that_collide(source: sa.Connection, target: sa.Connection) -> list[str]:
    problems = []
    for table in schema.copied_tables():
        for names in _unique_text_keys(target, table):
            if groups := _colliding(source, target, table, names):
                problems.append(
                    f"{table.name} ({', '.join(names)}): {len(groups)} groups of values that "
                    f"{schema.engine_name(target)} treats as the same (letter case, accents or "
                    f"trailing spaces). Change one of each, for example among ids {groups[:EXAMPLES]}"
                )
    return problems


def _colliding(
    source: sa.Connection,
    target: sa.Connection,
    table: sa.Table,
    names: list[str],
) -> list[str]:
    key = list(table.primary_key)[0]
    columns = [table.c[name] for name in dict.fromkeys([key.name, *names])]
    shape = sa.select(*columns).where(sa.false()).compile(target.engine)
    target.exec_driver_sql(f"CREATE TEMPORARY TABLE {KEYS} AS {shape}")
    try:
        keys = sa.table(KEYS, *(sa.column(c.name, c.type) for c in columns))
        statement = (
            sa.select(*columns)
            .where(*(table.c[name].isnot(None) for name in names))
            .execution_options(yield_per=CHUNK)
        )
        with source.execute(statement) as result:
            for rows in result.partitions(CHUNK):
                target.execute(sa.insert(keys), [dict(r._mapping) for r in rows])
        return list(
            target.scalars(
                sa.select(sa.func.group_concat(keys.c[key.name]))
                .group_by(*(keys.c[name] for name in names))
                .having(sa.func.count() > 1)
            )
        )
    finally:
        target.exec_driver_sql(f"DROP TEMPORARY TABLE {KEYS}")

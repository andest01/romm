import json
from datetime import UTC, datetime
from typing import Any, cast

import psycopg
import sqlalchemy as sa
from psycopg import sql

from . import progress, schema
from .checks import CHUNK, count_rows
from .values import fingerprint, strip_nul

TIMESTAMPS = frozenset({"created_at", "updated_at"})
EXAMPLES = 5


def _is_json(column: sa.Column[Any]) -> bool:
    return isinstance(column.type, sa.JSON)


def _read(columns: list[sa.Column[Any]]) -> list[sa.ColumnElement[Any]]:
    return [sa.cast(c, sa.Text).label(c.name) if _is_json(c) else c for c in columns]


def _comparable(column: sa.Column[Any], value: Any, *, strip: bool) -> Any:
    if _is_json(column) and value is not None:
        value = [json.loads(value)]
    return strip_nul(value) if strip else value


def _stripped(column: sa.Column[Any], value: Any) -> Any:
    if _is_json(column) and value is not None:
        return json.dumps(strip_nul(json.loads(value)))
    return strip_nul(value)


def _write(
    target: sa.Connection,
    table: sa.Table,
    columns: list[sa.Column[Any]],
    rows: list[dict[str, Any]],
) -> None:
    if schema.is_postgresql(target):
        _copy_into_postgresql(target, table, columns, rows)
    else:
        _insert_into_mariadb(target, table, columns, rows)


def _naive_utc(value: Any) -> Any:
    if isinstance(value, datetime) and value.tzinfo:
        return value.astimezone(UTC).replace(tzinfo=None)
    return value


def _insert_into_mariadb(
    target: sa.Connection,
    table: sa.Table,
    columns: list[sa.Column[Any]],
    rows: list[dict[str, Any]],
) -> None:
    untouched_json = sa.table(
        table.name,
        *(
            sa.column(c.name) if _is_json(c) else sa.column(c.name, c.type)
            for c in columns
        ),
    )
    target.execute(
        sa.insert(untouched_json),
        [{name: _naive_utc(value) for name, value in row.items()} for row in rows],
    )


def _copy_into_postgresql(
    target: sa.Connection,
    table: sa.Table,
    columns: list[sa.Column[Any]],
    rows: list[dict[str, Any]],
) -> None:
    dialect = target.dialect
    converters = [
        None if _is_json(c) else c.type.dialect_impl(dialect).bind_processor(dialect)
        for c in columns
    ]
    statement = sql.SQL("COPY {} ({}) FROM STDIN").format(
        sql.Identifier(table.name),
        sql.SQL(", ").join(sql.Identifier(c.name) for c in columns),
    )
    driver = cast("psycopg.Connection[Any]", target.connection.driver_connection)
    with driver.cursor() as cursor, cursor.copy(statement) as sink:
        for row in rows:
            sink.write_row(
                [
                    convert(row[c.name]) if convert else row[c.name]
                    for c, convert in zip(columns, converters, strict=True)
                ]
            )


def copy_tables(source: sa.Connection, target: sa.Connection, *, strip: bool) -> int:
    plan = {t: schema.stored_columns(target, t) for t in schema.copied_tables()}
    _empty(target)

    bar = progress.Progress("copy", count_rows(source, schema.copied_tables()))
    late: list[tuple[sa.Table, sa.Column[Any], list[dict[str, Any]]]] = []

    for table, columns in plan.items():
        key = list(table.primary_key)[0]
        deferred = schema.late_columns(table)
        links: dict[str, list[dict[str, Any]]] = {c.name: [] for c in deferred}
        statement = sa.select(*_read(columns)).execution_options(yield_per=CHUNK)
        with source.execute(statement) as result:
            for chunk in result.partitions(CHUNK):
                rows = [dict(row._mapping) for row in chunk]
                if strip:
                    rows = [
                        {c.name: _stripped(c, row[c.name]) for c in columns}
                        for row in rows
                    ]
                for column in deferred:
                    for row in rows:
                        if row[column.name] is not None:
                            links[column.name].append(
                                {"row_key": row[key.name], "link": row[column.name]}
                            )
                        row[column.name] = None
                _write(target, table, columns, rows)
                bar.advance(table.name, len(rows))
        late += [(table, c, links[c.name]) for c in deferred if links[c.name]]

    for table, column, values in late:
        _restore_links(target, table, column, values)

    if schema.is_postgresql(target):
        _reset_sequences(target)
    progress.info(f"Copied {bar.done:,} rows in {bar.seconds:,.1f} s")
    return bar.done


def _empty(target: sa.Connection) -> None:
    if schema.is_postgresql(target):
        names = ", ".join(f'"{t.name}"' for t in schema.all_tables())
        target.exec_driver_sql(f"TRUNCATE {names} CASCADE")
        return
    target.exec_driver_sql("SET foreign_key_checks = 0")
    try:
        for table in reversed(schema.all_tables()):
            target.execute(sa.delete(table))
    finally:
        target.exec_driver_sql("SET foreign_key_checks = 1")


def _restore_links(
    target: sa.Connection,
    table: sa.Table,
    column: sa.Column[Any],
    values: list[dict[str, Any]],
) -> None:
    key = list(table.primary_key)[0]
    assignments: dict[str, Any] = {column.name: sa.bindparam("link")}
    if "updated_at" in table.c:
        assignments["updated_at"] = table.c.updated_at
    target.execute(
        sa.update(table).where(key == sa.bindparam("row_key")).values(assignments),
        values,
    )


def _reset_sequences(target: sa.Connection) -> None:
    for table in schema.all_tables():
        key = list(table.primary_key)
        if len(key) != 1 or not isinstance(key[0].type, sa.Integer):
            continue
        sequence = target.scalar(
            sa.text("SELECT pg_get_serial_sequence(:t, :c)"),
            {"t": table.name, "c": key[0].name},
        )
        if sequence:
            highest = target.scalar(sa.select(sa.func.max(key[0]))) or 0
            target.execute(
                sa.text("SELECT setval(:s, :v, false)"),
                {"s": sequence, "v": highest + 1},
            )


def _digest(
    conn: sa.Connection,
    columns: list[sa.Column[Any]],
    bar: progress.Progress,
    *,
    strip: bool,
) -> tuple[int, int]:
    count, total = 0, 0
    statement = sa.select(*_read(columns)).execution_options(yield_per=CHUNK)
    with conn.execute(statement) as result:
        for chunk in result.partitions(CHUNK):
            for row in chunk:
                total += fingerprint(
                    _comparable(c, v, strip=strip)
                    for c, v in zip(columns, row, strict=True)
                )
            count += len(chunk)
            bar.advance(columns[0].table.name, len(chunk))
    return count, total


def _rows_by_key(
    conn: sa.Connection, table: sa.Table, columns: list[sa.Column[Any]], *, strip: bool
) -> dict[tuple[Any, ...], tuple[int, ...]]:
    key = list(table.primary_key)
    statement = sa.select(*key, *_read(columns)).execution_options(yield_per=CHUNK)
    with conn.execute(statement) as result:
        return {
            tuple(row[: len(key)]): tuple(
                fingerprint([_comparable(c, v, strip=strip)])
                for c, v in zip(columns, row[len(key) :], strict=True)
            )
            for row in result
        }


def _describe_rows(
    source: sa.Connection,
    target: sa.Connection,
    table: sa.Table,
    columns: list[sa.Column[Any]],
    *,
    strip: bool,
) -> list[str]:
    there = _rows_by_key(source, table, columns, strip=strip)
    here = _rows_by_key(target, table, columns, strip=False)
    wrong = sorted(k for k in there.keys() | here.keys() if there.get(k) != here.get(k))

    lines = []
    for key in wrong[:EXAMPLES]:
        label = ", ".join(
            f"{c.name} {v}" for c, v in zip(table.primary_key, key, strict=True)
        )
        if key not in here:
            what = f"missing from {schema.engine_name(target)}"
        elif key not in there:
            what = f"only in {schema.engine_name(target)}"
        else:
            what = ", ".join(
                c.name
                for c, a, b in zip(columns, there[key], here[key], strict=True)
                if a != b
            )
        lines.append(f"{table.name} differs at {label}: {what}")
    return lines


def verify_tables(
    source: sa.Connection, target: sa.Connection, *, strip: bool
) -> list[str]:
    counts = count_rows(source, schema.all_tables())
    bar = progress.Progress("verify", {name: 2 * rows for name, rows in counts.items()})
    differences = []
    for table in schema.all_tables():
        columns = schema.stored_columns(target, table)
        if table.name in schema.TRIGGER_TABLES:
            columns = [c for c in columns if c.name not in TIMESTAMPS]
        there = _digest(source, columns, bar, strip=strip)
        here = _digest(target, columns, bar, strip=False)
        if here != there:
            differences.append(
                f"{table.name} differs: {there[0]:,} rows in the source, {here[0]:,} in {schema.engine_name(target)}"
                + ("" if here[0] != there[0] else ", with different contents")
            )
            differences += _describe_rows(source, target, table, columns, strip=strip)
        elif there[0]:
            progress.info(f"verified {table.name}: {there[0]:,} rows")
    return differences

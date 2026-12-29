from pathlib import Path
from typing import Any

import sqlalchemy as sa
from alembic.script import ScriptDirectory

from models import load_all_models
from models.base import BaseModel

from .settings import ENGINE_NAMES

load_all_models()

VIEWS = frozenset({"sibling_roms", "virtual_collections", "roms_metadata"})
TRIGGER_TABLES = frozenset(
    {"virtual_collection_roms", "rom_identity_keys", "roms_facets", "roms_search"}
)
ALEMBIC_FOLDER = Path(__file__).resolve().parents[2] / "alembic"


def engine_name(bind: sa.Engine | sa.Connection) -> str:
    return ENGINE_NAMES[bind.dialect.name]


def is_postgresql(bind: sa.Engine | sa.Connection) -> bool:
    return bind.dialect.name == "postgresql"


def all_tables() -> list[sa.Table]:
    return [t for t in BaseModel.metadata.sorted_tables if t.name not in VIEWS]


def copied_tables() -> list[sa.Table]:
    return [t for t in all_tables() if t.name not in TRIGGER_TABLES]


def stored_columns(conn: sa.Connection, table: sa.Table) -> list[sa.Column[Any]]:
    writable = {
        c["name"]
        for c in sa.inspect(conn).get_columns(table.name)
        if "computed" not in c
    }
    return [c for c in table.columns if c.name in writable]


def late_columns(table: sa.Table) -> list[sa.Column[Any]]:
    return [
        fk.parent
        for fk in table.foreign_keys
        if fk.column.table is table
        or (fk.constraint is not None and fk.constraint.use_alter)
    ]


def code_revision() -> str:
    head = ScriptDirectory(str(ALEMBIC_FOLDER)).get_current_head()
    assert head
    return head


def migrations_behind(revision: str) -> int | None:
    script = ScriptDirectory(str(ALEMBIC_FOLDER))
    if revision not in {r.revision for r in script.walk_revisions()}:
        return None
    return sum(1 for _ in script.iterate_revisions("head", revision))


def database_revision(conn: sa.Connection) -> str | None:
    if not sa.inspect(conn).has_table("alembic_version"):
        return None
    return str(conn.scalar(sa.text("SELECT version_num FROM alembic_version")))

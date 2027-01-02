"""Give roms_facets the values the gallery filters, sorts, groups and searches by

Revision ID: 0183_widen_roms_facets
Revises: 0182_drop_unused_rom_indexes
Create Date: 2027-01-02 00:00:00.000000

"""

from typing import Any

import sqlalchemy as sa
from alembic import op

from models.base import FILE_NAME_MAX_LENGTH
from models.rom import NAME_SORT_KEY_MAX_LENGTH
from utils.database import (
    ROMS_FACETS_TITLES_FULLTEXT_INDEX,
    ROMS_FACETS_TITLES_TRGM_INDEX,
    ExactText,
    is_mysql_server,
    is_postgresql,
)

revision = "0183_widen_roms_facets"
down_revision = "0182_drop_unused_rom_indexes"
branch_labels = None
depends_on = None

TABLE = "roms_facets"

MIRRORED_BEFORE = (
    ("platform_id", "platform_id"),
    ("genres", "generated_genres"),
    ("franchises", "generated_franchises"),
    ("collections", "generated_collections"),
    ("companies", "generated_companies"),
    ("game_modes", "generated_game_modes"),
    ("age_ratings", "generated_age_ratings"),
    ("player_count", "generated_player_count"),
    ("regions", "regions"),
    ("languages", "languages"),
    ("tags", "tags"),
    ("publishers", "generated_publishers"),
    ("developers", "generated_developers"),
    ("igdb_id", "igdb_id"),
    ("ss_id", "ss_id"),
    ("moby_id", "moby_id"),
    ("launchbox_id", "launchbox_id"),
    ("ra_id", "ra_id"),
    ("hasheous_id", "hasheous_id"),
    ("tgdb_id", "tgdb_id"),
    ("flashpoint_id", "flashpoint_id"),
    ("hltb_id", "hltb_id"),
    ("demozoo_id", "demozoo_id"),
    ("pouet_id", "pouet_id"),
    ("csdb_id", "csdb_id"),
    ("gamelist_id", "gamelist_id"),
    ("libretro_id", "libretro_id"),
    ("steam_id", "steam_id"),
    ("keywords", "generated_keywords"),
    ("themes", "generated_themes"),
    ("player_perspectives", "generated_player_perspectives"),
    ("min_age", "min_age"),
    ("release_types", "release_types"),
    ("gog_id", "gog_id"),
    ("arcadedb_id", "arcadedb_id"),
    ("ifdb_id", "ifdb_id"),
)
MIRRORED_NOW = (
    ("name_sort_key", "name_sort_key"),
    ("fs_size_bytes", "fs_size_bytes"),
    ("rating", "generated_average_rating"),
    ("release_date", "generated_first_release_date"),
    ("hltb_main_story", "generated_hltb_main_story"),
    ("added_at", "created_at"),
    ("missing", "missing_from_fs"),
    ("physical", "is_physical"),
    ("primary_region", "generated_primary_region"),
    ("version_name", "fs_name_no_ext"),
)
PRERELEASE_TAGS = ("demo", "beta", "proto", "sample", "kiosk", "preview")
MATCH_IDS = (
    "igdb_id",
    "ss_id",
    "moby_id",
    "launchbox_id",
    "ra_id",
    "hasheous_id",
    "tgdb_id",
    "hltb_id",
    "demozoo_id",
    "pouet_id",
    "csdb_id",
    "steam_id",
    "gog_id",
)
TEXT_MATCH_IDS = (
    "flashpoint_id",
    "arcadedb_id",
    "ifdb_id",
    "gamelist_id",
    "libretro_id",
)
VERIFIED_KEYS = (
    ("hasheous_metadata", "tosec_match"),
    ("hasheous_metadata", "mame_arcade_match"),
    ("hasheous_metadata", "mame_mess_match"),
    ("hasheous_metadata", "nointro_match"),
    ("hasheous_metadata", "redump_match"),
    ("hasheous_metadata", "mame_redump_match"),
    ("hasheous_metadata", "whdload_match"),
    ("hasheous_metadata", "ra_match"),
    ("hasheous_metadata", "fbneo_match"),
    ("hasheous_metadata", "puredos_match"),
    ("ra_metadata", "hash_match"),
)
WATCHED = tuple(
    dict.fromkeys(
        [source for _, source in MIRRORED_BEFORE + MIRRORED_NOW]
        + ["search_titles", "hasheous_metadata", "ra_metadata"]
    )
)

COVER = ("platform_id", "min_age", "matched", "missing", "physical", "verified")
FACETS_INDEXES = {
    "idx_roms_facets_name": (
        "name_sort_key",
        "rom_id",
        "group_id",
        *COVER,
        "fs_size_bytes",
        "rating",
        "release_date",
        "hltb_main_story",
        "added_at",
    ),
    "idx_roms_facets_group": (
        "group_id",
        "prerelease",
        "primary_region",
        "version_name",
        "rom_id",
        *COVER,
        "rating",
        "release_date",
        "hltb_main_story",
    ),
    "idx_roms_facets_platform_name": (
        "platform_id",
        "name_sort_key",
        "rom_id",
        "group_id",
        *COVER[1:],
    ),
    "idx_roms_facets_rom": ("rom_id", "group_id", *COVER),
}
ROM_USER_INDEXES = {
    "ix_rom_user_user_rom_played": (
        "user_id",
        "rom_id",
        "last_played",
        "hidden",
        "is_main_sibling",
    ),
    "ix_rom_user_user_hidden": ("user_id", "hidden", "rom_id"),
    "ix_rom_user_user_main": ("user_id", "is_main_sibling", "rom_id"),
}
OLD_PLATFORM_INDEX = "idx_roms_facets_platform_id"
OLD_ROM_USER_INDEX = "ix_rom_user_user_rom"


GROUP_TRIGGERS = {
    "insert": ("NEW.group_id", "NEW.rom_id"),
    "update": ("NEW.group_id", "NEW.rom_id"),
    "delete": ("NULL", "OLD.rom_id"),
}


def _same_text_type(conn: sa.Connection, name: str, length: int) -> sa.String:
    stored = next(
        column["type"]
        for column in sa.inspect(conn).get_columns("roms")
        if column["name"] == name
    )
    return sa.String(length=length, collation=getattr(stored, "collation", None))


def _new_columns(conn: sa.Connection) -> list[sa.Column[Any]]:
    def flag(name: str) -> sa.Column[Any]:
        return sa.Column(name, sa.Boolean(), nullable=False, server_default=sa.false())

    return [
        sa.Column("group_id", sa.Integer(), nullable=True),
        flag("prerelease"),
        sa.Column(
            "primary_region",
            _same_text_type(conn, "generated_primary_region", 50),
            nullable=True,
        ),
        sa.Column(
            "version_name",
            _same_text_type(conn, "fs_name_no_ext", FILE_NAME_MAX_LENGTH),
            nullable=True,
        ),
        flag("matched"),
        flag("missing"),
        flag("physical"),
        flag("verified"),
        sa.Column(
            "name_sort_key",
            _same_text_type(conn, "name_sort_key", NAME_SORT_KEY_MAX_LENGTH),
            nullable=True,
        ),
        sa.Column("titles", ExactText(), nullable=True),
        sa.Column("fs_size_bytes", sa.BigInteger(), nullable=False, server_default="0"),
        sa.Column("rating", sa.Double(), nullable=True),
        sa.Column("release_date", sa.BigInteger(), nullable=True),
        sa.Column("hltb_main_story", sa.BigInteger(), nullable=True),
        sa.Column("added_at", sa.TIMESTAMP(timezone=True), nullable=True),
    ]


def _titles(pg: bool, row: str) -> str:
    blank = "chr(31) || chr(31)" if pg else "CHAR(31, 31 USING utf8mb4)"
    return f"COALESCE({row}.search_titles, {blank})"


def _matched(row: str) -> str:
    return " OR ".join(
        [f"COALESCE({row}.{column}, 0) <> 0" for column in MATCH_IDS]
        + [f"COALESCE({row}.{column}, '') <> ''" for column in TEXT_MATCH_IDS]
    )


def _verified(pg: bool, row: str) -> str:
    def is_true(column: str, key: str) -> str:
        if pg:
            return f"COALESCE({row}.{column} -> '{key}' = 'true'::jsonb, FALSE)"
        return (
            f"COALESCE(JSON_UNQUOTE(JSON_EXTRACT({row}.{column}, '$.{key}')) "
            "= 'true', FALSE)"
        )

    return " OR ".join(is_true(column, key) for column, key in VERIFIED_KEYS)


def _prerelease(pg: bool, row: str) -> str:
    return (
        f"LOWER({row}.fs_name_no_ext) {'~' if pg else 'REGEXP'} "
        f"'[(]({'|'.join(PRERELEASE_TAGS)})'"
    )


def _gallery_values(pg: bool, row: str) -> dict[str, str]:
    return {
        **{target: f"{row}.{source}" for target, source in MIRRORED_NOW},
        "prerelease": f"COALESCE({_prerelease(pg, row)}, FALSE)",
        "titles": _titles(pg, row),
        "matched": f"({_matched(row)})",
        "verified": f"({_verified(pg, row)})",
    }


def _create_triggers(pg: bool) -> None:
    values = {
        **{target: f"NEW.{source}" for target, source in MIRRORED_BEFORE},
        **_gallery_values(pg, "NEW"),
    }
    same = "IS NOT DISTINCT FROM" if pg else "<=>"
    unchanged = " AND ".join(f"NEW.{column} {same} OLD.{column}" for column in WATCHED)
    assignments = ", ".join(f"{target} = {value}" for target, value in values.items())
    insert = (
        f"INSERT INTO {TABLE} (rom_id, {', '.join(values)}) "  # nosec B608
        f"VALUES (NEW.id, {', '.join(values.values())})"
    )
    update = (
        f"UPDATE {TABLE} SET {assignments}, "  # nosec B608
        "updated_at = CURRENT_TIMESTAMP WHERE rom_id = NEW.id"
    )

    if pg:
        op.execute(sa.text(f"""
CREATE OR REPLACE FUNCTION romm_sync_rom_facets() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        {insert};
    ELSIF NOT ({unchanged}) THEN
        {update};
    END IF;
    RETURN NULL;
END $$
""".replace(":", "\\:")))
        return

    search_update = (
        f"UPDATE roms_search SET titles = {_titles(pg, 'NEW')}, "  # nosec B608
        "updated_at = CURRENT_TIMESTAMP WHERE rom_id = NEW.id"
    )
    # MariaDB adds the rows of a trigger's UPDATE to a many-row statement's count, and
    # SQLAlchemy then refuses the save. MySQL 8.4 and later lose a trigger's full-text
    # write when a later trigger hits ON DUPLICATE KEY. Neither form suits both.
    if not is_mysql_server(op.get_bind().dialect):
        on_duplicate = ", ".join(f"{target} = VALUES({target})" for target in values)
        update = (
            f"{insert} ON DUPLICATE KEY UPDATE {on_duplicate}, "
            "updated_at = CURRENT_TIMESTAMP"
        )
        search_update = (
            "INSERT INTO roms_search (rom_id, titles) "  # nosec B608
            f"VALUES (NEW.id, {_titles(pg, 'NEW')}) "
            "ON DUPLICATE KEY UPDATE titles = VALUES(titles), "
            "updated_at = CURRENT_TIMESTAMP"
        )

    _drop_mysql_triggers()
    op.execute(
        "CREATE TRIGGER roms_search_after_update AFTER UPDATE ON roms FOR EACH ROW\n"
        "BEGIN\n"
        "  IF NOT (NEW.search_titles <=> OLD.search_titles) THEN\n"
        f"    {search_update};\n"
        "  END IF;\n"
        "END"
    )
    op.execute(
        "CREATE TRIGGER roms_facets_after_insert AFTER INSERT ON roms\n"
        f"FOR EACH ROW PRECEDES roms_search_after_insert\n{insert}"
    )
    op.execute(
        "CREATE TRIGGER roms_facets_after_update AFTER UPDATE ON roms\n"
        "FOR EACH ROW PRECEDES roms_search_after_update\n"
        f"BEGIN\n  IF NOT ({unchanged}) THEN\n    {update};\n  END IF;\nEND"
    )


def _create_group_triggers(pg: bool) -> None:
    def copy(event: str) -> str:
        group_id, rom_id = GROUP_TRIGGERS[event]
        return (
            f"UPDATE {TABLE} SET group_id = {group_id} "  # nosec B608
            f"WHERE rom_id = {rom_id}"
        )

    _drop_group_triggers(pg)
    if pg:
        op.execute(f"""
CREATE FUNCTION romm_sync_facets_group() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        {copy("delete")};
    ELSE
        {copy("insert")};
    END IF;
    RETURN NULL;
END $$
""")
        op.execute(
            "CREATE TRIGGER rom_sibling_groups_sync_facets "
            "AFTER INSERT OR UPDATE OR DELETE ON rom_sibling_groups "
            "FOR EACH ROW EXECUTE FUNCTION romm_sync_facets_group()"
        )
        return
    for event in GROUP_TRIGGERS:
        op.execute(
            f"CREATE TRIGGER rom_sibling_groups_after_{event} "
            f"AFTER {event.upper()} ON rom_sibling_groups FOR EACH ROW\n{copy(event)}"
        )


def _drop_group_triggers(pg: bool) -> None:
    if pg:
        op.execute(
            "DROP TRIGGER IF EXISTS rom_sibling_groups_sync_facets "
            "ON rom_sibling_groups"
        )
        op.execute("DROP FUNCTION IF EXISTS romm_sync_facets_group()")
        return
    for event in GROUP_TRIGGERS:
        op.execute(f"DROP TRIGGER IF EXISTS rom_sibling_groups_after_{event}")


def _drop_mysql_triggers() -> None:
    for name in (
        "roms_facets_after_insert",
        "roms_facets_after_update",
        "roms_search_after_update",
    ):
        op.execute(f"DROP TRIGGER IF EXISTS {name}")


def _restore_triggers(pg: bool) -> None:
    targets = ", ".join(target for target, _ in MIRRORED_BEFORE)
    insert = (
        f"INSERT INTO {TABLE} (rom_id, {targets}) "  # nosec B608
        f"VALUES (NEW.id, {', '.join(f'NEW.{source}' for _, source in MIRRORED_BEFORE)})"
    )
    if pg:
        assignments = ", ".join(
            f"{target} = EXCLUDED.{target}" for target, _ in MIRRORED_BEFORE
        )
        op.execute(f"""
CREATE OR REPLACE FUNCTION romm_sync_rom_facets() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    {insert}
    ON CONFLICT (rom_id) DO UPDATE SET {assignments}, updated_at = NOW();
    RETURN NULL;
END $$
""")  # nosec B608
        return

    _drop_mysql_triggers()
    op.execute(
        "CREATE TRIGGER roms_search_after_update AFTER UPDATE ON roms FOR EACH ROW\n"
        "BEGIN\n"
        "  IF NOT (NEW.search_titles <=> OLD.search_titles) THEN\n"
        "    INSERT INTO roms_search (rom_id, titles) "  # nosec B608
        f"VALUES (NEW.id, {_titles(pg, 'NEW')}) "
        "ON DUPLICATE KEY UPDATE titles = VALUES(titles), "
        "updated_at = CURRENT_TIMESTAMP;\n"
        "  END IF;\n"
        "END"
    )
    assignments = ", ".join(
        f"{target} = VALUES({target})" for target, _ in MIRRORED_BEFORE
    )
    for event in ("insert", "update"):
        op.execute(
            f"CREATE TRIGGER roms_facets_after_{event} AFTER {event.upper()} ON roms\n"
            f"FOR EACH ROW PRECEDES roms_search_after_{event}\n{insert} "
            f"ON DUPLICATE KEY UPDATE {assignments}, updated_at = CURRENT_TIMESTAMP"
        )


def _fill(pg: bool) -> None:
    values = {
        "rom_id": "r.id",
        **{target: f"r.{source}" for target, source in MIRRORED_BEFORE},
        **_gallery_values(pg, "r"),
        "group_id": "g.group_id",
    }
    # MariaDB and MySQL commit a TRUNCATE at once, so a killed upgrade would leave the
    # table empty. On PostgreSQL a DELETE would leave it twice its size.
    op.execute(f"{'TRUNCATE TABLE' if pg else 'DELETE FROM'} {TABLE}")  # nosec B608
    op.execute(
        sa.text(
            (
                f"INSERT INTO {TABLE} ({', '.join(values)}) "  # nosec B608
                f"SELECT {', '.join(values.values())} FROM roms r "
                "LEFT JOIN rom_sibling_groups g ON g.rom_id = r.id ORDER BY r.id"
            ).replace(":", "\\:")
        )
    )


def _index_names(conn: sa.Connection, table: str) -> set[str | None]:
    return {index["name"] for index in sa.inspect(conn).get_indexes(table)}


def upgrade() -> None:
    conn = op.get_bind()
    pg = is_postgresql(conn)

    for column in _new_columns(conn):
        op.add_column(TABLE, column, if_not_exists=True)
    _create_triggers(pg)
    _create_group_triggers(pg)
    _fill(pg)

    if pg:
        op.execute(
            f"CREATE INDEX IF NOT EXISTS {ROMS_FACETS_TITLES_TRGM_INDEX} ON {TABLE} "
            "USING gin (titles gin_trgm_ops) WITH (fastupdate = off)"
        )
    elif ROMS_FACETS_TITLES_FULLTEXT_INDEX not in _index_names(conn, TABLE):
        op.execute(
            f"CREATE FULLTEXT INDEX {ROMS_FACETS_TITLES_FULLTEXT_INDEX} "
            f"ON {TABLE} (titles)"
        )
    for name, columns in FACETS_INDEXES.items():
        op.create_index(name, TABLE, list(columns), if_not_exists=True)
    op.drop_index(OLD_PLATFORM_INDEX, table_name=TABLE, if_exists=True)
    for name, columns in ROM_USER_INDEXES.items():
        op.create_index(name, "rom_user", list(columns), if_not_exists=True)
    op.drop_index(OLD_ROM_USER_INDEX, table_name="rom_user", if_exists=True)


def downgrade() -> None:
    conn = op.get_bind()
    pg = is_postgresql(conn)

    _drop_group_triggers(pg)
    _restore_triggers(pg)
    op.create_index(
        OLD_ROM_USER_INDEX, "rom_user", ["user_id", "rom_id"], if_not_exists=True
    )
    for name in ROM_USER_INDEXES:
        op.drop_index(name, table_name="rom_user", if_exists=True)
    op.create_index(OLD_PLATFORM_INDEX, TABLE, ["platform_id"], if_not_exists=True)
    for name in (
        *FACETS_INDEXES,
        ROMS_FACETS_TITLES_TRGM_INDEX if pg else ROMS_FACETS_TITLES_FULLTEXT_INDEX,
    ):
        op.drop_index(name, table_name=TABLE, if_exists=True)
    for column in _new_columns(conn):
        op.drop_column(TABLE, column.name, if_exists=True)

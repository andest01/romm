"""Add games, and give every ROM one

Revision ID: 0184_games
Revises: 0183_widen_roms_facets
Create Date: 2027-01-02 00:00:00.000000

"""

import sqlalchemy as sa
from alembic import op

from models.rom import NAME_SORT_KEY_MAX_LENGTH
from utils.database import is_postgresql

revision = "0184_games"
down_revision = "0183_widen_roms_facets"
branch_labels = None
depends_on = None

FACETS = "roms_facets"
GAMES = "games"
GAME_KEY = "fk_roms_facets_game_id"
GAMES_INDEXES = {
    "idx_games_name": ("name_sort_key", "id", "platform_id"),
    "idx_games_platform_name": ("platform_id", "name_sort_key", "id"),
}
FACETS_INDEX = "idx_roms_facets_game"
FACETS_INDEX_COLUMNS = (
    "game_id",
    "prerelease",
    "primary_region",
    "version_name",
    "rom_id",
    "platform_id",
    "min_age",
    "matched",
    "missing",
    "physical",
    "verified",
    "rating",
    "release_date",
    "hltb_main_story",
)
PROVIDERS = (
    "igdb_id",
    "moby_id",
    "ss_id",
    "launchbox_id",
    "ra_id",
    "hasheous_id",
    "tgdb_id",
    "steam_id",
    "flashpoint_id",
    "gog_id",
    "demozoo_id",
    "pouet_id",
    "csdb_id",
)
WATCHED = ("game_id", "platform_id", "name_sort_key", *PROVIDERS)
MYSQL_TRIGGERS = (
    "games_before_facets_insert",
    "games_after_facets_update",
    "games_after_facets_delete",
    "games_before_roms_delete",
)


def _naming_order(row: str) -> str:
    ranks = " ".join(
        f"WHEN {row}.{column} IS NOT NULL THEN {rank}"
        for rank, column in enumerate(PROVIDERS)
    )
    return f"CASE {ranks} ELSE {len(PROVIDERS)} END, {row}.name_sort_key"


def _name_game(pg: bool, game_id: str) -> str:
    source = (
        f"FROM {FACETS} f WHERE f.game_id = {game_id} "
        f"ORDER BY {_naming_order('f')} LIMIT 1"
    )
    if pg:
        return (
            f"PERFORM 1 FROM {GAMES} WHERE id = {game_id} FOR UPDATE;\n"  # nosec B608
            f"UPDATE {GAMES} SET (platform_id, name_sort_key, updated_at) = "
            "(SELECT f.platform_id, COALESCE(f.name_sort_key, ''), CURRENT_TIMESTAMP "
            f"{source}) WHERE id = {game_id} "
            f"AND EXISTS (SELECT 1 FROM {FACETS} f WHERE f.game_id = {game_id});"
        )
    # MariaDB adds a trigger's UPDATE, SELECT ... INTO or INSERT ... SELECT to the row
    # count that SQLAlchemy checks, but not its SET or INSERT ... VALUES.
    return (
        "BEGIN\n"  # nosec B608
        "DECLARE new_platform_id INT;\n"
        f"DECLARE new_name VARCHAR({NAME_SORT_KEY_MAX_LENGTH}) CHARACTER SET utf8mb4;\n"
        f"SET new_platform_id = (SELECT f.platform_id {source} LOCK IN SHARE MODE);\n"
        "SET new_name = "
        f"(SELECT COALESCE(f.name_sort_key, '') {source} LOCK IN SHARE MODE);\n"
        "IF new_platform_id IS NOT NULL THEN\n"
        f"INSERT INTO {GAMES} (id, platform_id, name_sort_key) "
        f"VALUES ({game_id}, new_platform_id, new_name) ON DUPLICATE KEY UPDATE "
        "platform_id = new_platform_id, name_sort_key = new_name, "
        "updated_at = CURRENT_TIMESTAMP;\n"
        "END IF;\nEND;"
    )


def _drop_if_empty(pg: bool, game_id: str) -> str:
    lock = f"PERFORM 1 FROM {GAMES} WHERE id = {game_id} FOR UPDATE;\n" if pg else ""
    return (
        f"{lock}DELETE FROM {GAMES} WHERE id = {game_id} AND NOT EXISTS "  # nosec B608
        f"(SELECT 1 FROM {FACETS} f WHERE f.game_id = {game_id});"
    )


def _create_triggers(pg: bool) -> None:
    same = "IS NOT DISTINCT FROM" if pg else "<=>"
    unchanged = " AND ".join(f"NEW.{column} {same} OLD.{column}" for column in WATCHED)
    new_game = (
        f"INSERT INTO {GAMES} (platform_id, name_sort_key) "  # nosec B608
        "VALUES (NEW.platform_id, COALESCE(NEW.name_sort_key, ''))"
    )
    on_update = (
        f"IF NOT ({unchanged}) THEN\n"
        f"{_name_game(pg, 'NEW.game_id')}\n"
        "IF NEW.game_id <> OLD.game_id THEN\n"
        f"{_name_game(pg, 'OLD.game_id')}\n"
        f"{_drop_if_empty(pg, 'OLD.game_id')}\n"
        "END IF;\nEND IF;"
    )
    on_delete = f"{_name_game(pg, 'OLD.game_id')}\n{_drop_if_empty(pg, 'OLD.game_id')}"
    _drop_triggers(pg)
    if pg:
        op.execute(sa.text(f"""
CREATE FUNCTION romm_give_rom_a_game() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.game_id IS NULL THEN
        {new_game} RETURNING id INTO NEW.game_id;
    END IF;
    RETURN NEW;
END $$
"""))
        op.execute(sa.text(f"""
CREATE FUNCTION romm_sync_games() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        {on_delete}
    ELS{on_update}
    RETURN NULL;
END $$
"""))
        op.execute(
            f"CREATE TRIGGER roms_facets_give_game BEFORE INSERT ON {FACETS} "
            "FOR EACH ROW EXECUTE FUNCTION romm_give_rom_a_game()"
        )
        op.execute(
            f"CREATE TRIGGER roms_facets_sync_games AFTER UPDATE OR DELETE ON {FACETS} "
            "FOR EACH ROW EXECUTE FUNCTION romm_sync_games()"
        )
        return

    # The update trigger on `roms` is an upsert, so this also runs for ROMs that
    # already have a game.
    op.execute(
        f"CREATE TRIGGER games_before_facets_insert BEFORE INSERT ON {FACETS} "  # nosec B608
        "FOR EACH ROW\nBEGIN\n"
        "IF COALESCE(NEW.game_id, 0) = 0 THEN\n"
        f"SET NEW.game_id = (SELECT f.game_id FROM {FACETS} f "
        "WHERE f.rom_id = NEW.rom_id);\n"
        "END IF;\n"
        "IF COALESCE(NEW.game_id, 0) = 0 THEN\n"
        f"{new_game};\nSET NEW.game_id = LAST_INSERT_ID();\n"
        "END IF;\nEND"
    )
    op.execute(
        f"CREATE TRIGGER games_after_facets_update AFTER UPDATE ON {FACETS} "
        f"FOR EACH ROW\nBEGIN\n{on_update}\nEND"
    )
    op.execute(
        f"CREATE TRIGGER games_after_facets_delete AFTER DELETE ON {FACETS} "
        f"FOR EACH ROW\nBEGIN\n{on_delete}\nEND"
    )
    # A cascade doesn't fire triggers on MariaDB and MySQL.
    op.execute(
        "CREATE TRIGGER games_before_roms_delete BEFORE DELETE ON roms "  # nosec B608
        f"FOR EACH ROW DELETE FROM {FACETS} WHERE rom_id = OLD.id"
    )


def _drop_triggers(pg: bool) -> None:
    if pg:
        for name in ("roms_facets_give_game", "roms_facets_sync_games"):
            op.execute(f"DROP TRIGGER IF EXISTS {name} ON {FACETS}")
        for name in ("romm_give_rom_a_game", "romm_sync_games"):
            op.execute(f"DROP FUNCTION IF EXISTS {name}()")
        return
    for name in MYSQL_TRIGGERS:
        op.execute(f"DROP TRIGGER IF EXISTS {name}")


def _fill(pg: bool) -> None:
    op.execute(
        f"INSERT INTO {GAMES} (id, platform_id, name_sort_key) "  # nosec B608
        "SELECT n.id, n.platform_id, n.name_sort_key FROM ("
        "SELECT COALESCE(f.group_id, f.rom_id) AS id, f.platform_id, "
        "COALESCE(f.name_sort_key, '') AS name_sort_key, ROW_NUMBER() OVER ("
        "PARTITION BY COALESCE(f.group_id, f.rom_id) "
        f"ORDER BY {_naming_order('f')}, f.rom_id) AS place FROM {FACETS} f"
        f") n WHERE n.place = 1 AND n.id NOT IN (SELECT id FROM {GAMES}) ORDER BY n.id"
    )
    op.execute(
        f"UPDATE {FACETS} SET game_id = COALESCE(group_id, rom_id) "  # nosec B608
        "WHERE game_id IS NULL"
    )
    if pg:
        op.execute(
            f"SELECT setval(pg_get_serial_sequence('{GAMES}', 'id'), "  # nosec B608
            f"(SELECT COALESCE(MAX(id), 0) + 1 FROM {GAMES}), false)"
        )


def upgrade() -> None:
    conn = op.get_bind()
    pg = is_postgresql(conn)
    sort_key = next(
        column["type"]
        for column in sa.inspect(conn).get_columns("roms")
        if column["name"] == "name_sort_key"
    )
    op.create_table(
        GAMES,
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column(
            "platform_id",
            sa.Integer(),
            sa.ForeignKey("platforms.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "name_sort_key",
            sa.String(
                length=NAME_SORT_KEY_MAX_LENGTH,
                collation=getattr(sort_key, "collation", None),
            ),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.TIMESTAMP(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.TIMESTAMP(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        if_not_exists=True,
    )
    op.add_column(FACETS, sa.Column("game_id", sa.Integer()), if_not_exists=True)
    _fill(pg)
    # MariaDB refuses a bulk insert that leaves out a column with no default, before
    # the trigger can give each row its game.
    op.alter_column(
        FACETS,
        "game_id",
        existing_type=sa.Integer(),
        nullable=False,
        server_default=None if pg else "0",
    )
    for name, columns in GAMES_INDEXES.items():
        op.create_index(name, GAMES, list(columns), if_not_exists=True)
    op.create_index(
        FACETS_INDEX, FACETS, list(FACETS_INDEX_COLUMNS), if_not_exists=True
    )
    if GAME_KEY not in {k["name"] for k in sa.inspect(conn).get_foreign_keys(FACETS)}:
        op.create_foreign_key(GAME_KEY, FACETS, GAMES, ["game_id"], ["id"])
    _create_triggers(pg)


def downgrade() -> None:
    conn = op.get_bind()
    _drop_triggers(is_postgresql(conn))
    if GAME_KEY in {k["name"] for k in sa.inspect(conn).get_foreign_keys(FACETS)}:
        op.drop_constraint(GAME_KEY, FACETS, type_="foreignkey")
    op.drop_index(FACETS_INDEX, table_name=FACETS, if_exists=True)
    op.drop_column(FACETS, "game_id", if_exists=True)
    op.drop_table(GAMES, if_exists=True)

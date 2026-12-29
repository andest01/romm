import os
import subprocess
import sys
import uuid
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path

import psycopg
import pytest
import sqlalchemy as sa
from tools.db_migration import commands, doctor, runner, schema
from tools.db_migration.progress import Progress
from tools.db_migration.settings import MigrationConfigError, source_url
from tools.db_migration.transfer import verify_tables
from tools.db_migration.values import canonical, has_nul, strip_nul

from config import ROMM_DB_DRIVER
from handler.database.base_handler import sync_engine
from models import load_all_models
from models.base import BaseModel

load_all_models()

SOURCE_URL = os.environ.get("MIGRATION_TEST_SOURCE_URL")
BACKEND = Path(__file__).resolve().parents[2]

needs_both_engines = pytest.mark.skipif(
    not SOURCE_URL or ROMM_DB_DRIVER != "postgresql",
    reason="needs MIGRATION_TEST_SOURCE_URL and a PostgreSQL test database",
)


def table(name: str) -> sa.Table:
    return BaseModel.metadata.tables[name]


def test_source_url_reads_the_migrate_from_variables():
    url = source_url(
        {
            "MIGRATE_FROM_DB_HOST": "old-db",
            "MIGRATE_FROM_DB_USER": "romm-user",
            "MIGRATE_FROM_DB_PASSWD": "p@ss",
        }
    )

    assert (url.drivername, url.host, url.port, url.database, url.password) == (
        "mariadb+mariadbconnector",
        "old-db",
        3306,
        "romm",
        "p@ss",
    )


def test_source_url_names_every_missing_variable():
    with pytest.raises(MigrationConfigError) as raised:
        source_url({"MIGRATE_FROM_DB_HOST": "old-db"})

    assert "MIGRATE_FROM_DB_USER" in str(raised.value)
    assert "MIGRATE_FROM_DB_PASSWD" in str(raised.value)


def test_nul_characters_are_found_and_removed_at_any_depth():
    value = {"a": ["ok", "b\x00ad"], "c\x00": 1}

    assert has_nul(value)
    assert strip_nul(value) == {"a": ["ok", "bad"], "c": 1}
    assert not has_nul(strip_nul(value))


def test_canonical_treats_the_same_instant_and_number_as_equal():
    assert canonical(datetime(2026, 1, 1, 12)) == canonical(
        datetime(2026, 1, 1, 12, tzinfo=UTC)
    )
    assert canonical(1.00000001) == canonical(1.0)
    assert canonical(datetime(2026, 1, 1, 12, 0, 0, 654321)) == canonical(
        datetime(2026, 1, 1, 12)
    )


def test_progress_estimates_from_the_current_table_once_per_interval():
    lines: list[str] = []
    clock = iter([0.0, 10.0, 11.0, 13.0]).__next__
    progress = Progress(
        "copy", {"saves": 100, "roms": 600, "states": 300}, lines.append, clock
    )

    progress.advance("saves", 100)
    progress.advance("roms", 100)
    progress.advance("roms", 200)

    assert lines == [
        "copy  saves  100 of 100 rows  10 rows/s  about 0 s left for this table",
        "copy  roms  300 of 600 rows  100 rows/s  about 3 s left for this table",
    ]


def mariadb_with_schema(suffix: str) -> Iterator[sa.Engine]:
    assert SOURCE_URL
    url = sa.make_url(SOURCE_URL)
    url = url.set(database=f"{url.database}{suffix}")
    admin = sa.create_engine(url.set(database="information_schema"))
    with admin.begin() as conn:
        conn.exec_driver_sql(f"DROP DATABASE IF EXISTS `{url.database}`")
        conn.exec_driver_sql(f"CREATE DATABASE `{url.database}`")
    subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=BACKEND,
        check=True,
        capture_output=True,
        env=os.environ
        | {
            "ROMM_DB_DRIVER": "mariadb",
            "DB_HOST": str(url.host),
            "DB_PORT": str(url.port),
            "DB_USER": str(url.username),
            "DB_PASSWD": str(url.password),
            "DB_NAME": str(url.database),
        },
    )
    engine = sa.create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture(scope="module")
def source_schema() -> Iterator[sa.Engine]:
    yield from mariadb_with_schema("")


@pytest.fixture(scope="module")
def spare_schema() -> Iterator[sa.Engine]:
    yield from mariadb_with_schema("_back")


def empty(conn: sa.Connection) -> None:
    conn.execute(sa.update(table("channels")).values(current_snapshot_id=None))
    conn.execute(sa.update(table("snapshots")).values(parent_snapshot_id=None))
    for name in (
        "snapshots",
        "channels",
        "rom_notes",
        "rom_user",
        "roms",
        "users",
        "platforms",
    ):
        conn.execute(sa.delete(table(name)))


@pytest.fixture
def spare(spare_schema: sa.Engine) -> Iterator[sa.Engine]:
    with spare_schema.begin() as conn:
        conn.exec_driver_sql("ALTER TABLE alembic_version COMMENT = ''")
        empty(conn)
    yield spare_schema


@pytest.fixture
def source(source_schema: sa.Engine) -> Iterator[sa.Engine]:
    head = schema.code_revision()
    with source_schema.begin() as conn:
        conn.execute(
            sa.text("UPDATE alembic_version SET version_num = :head"), {"head": head}
        )
        empty(conn)
        conn.execute(
            sa.insert(table("platforms")),
            [{"id": 7, "slug": "snes", "fs_slug": "snes", "name": "Super Nintendo"}],
        )
        conn.execute(
            sa.insert(table("roms")),
            [
                {
                    "id": 41,
                    "platform_id": 7,
                    "name": "Pokémon ドラゴン",
                    "fs_name": "pokemon.sfc",
                    "fs_name_no_tags": "pokemon",
                    "fs_name_no_ext": "pokemon",
                    "fs_extension": "sfc",
                    "fs_path": "snes/roms",
                    "full_path_hash": "a" * 64,
                    "igdb_id": 3,
                    "igdb_metadata": {"genres": ["RPG"], "total_rating": "88.5"},
                }
            ],
        )
        conn.execute(
            sa.insert(table("users")),
            [{"id": 5, "username": "emily", "hashed_password": "x", "role": "admin"}],
        )
        conn.execute(
            sa.insert(table("rom_user")), [{"id": 6, "rom_id": 41, "user_id": 5}]
        )
        conn.execute(
            sa.insert(table("rom_notes")),
            [
                {
                    "id": 8,
                    "rom_id": 41,
                    "user_id": 5,
                    "title": "t",
                    "content": "old note",
                }
            ],
        )
    yield source_schema


@pytest.fixture
def target() -> Iterator[sa.Engine]:
    def forget_migration() -> None:
        with sync_engine.begin() as conn:
            conn.exec_driver_sql("COMMENT ON TABLE alembic_version IS NULL")

    forget_migration()
    yield sync_engine
    forget_migration()


def count(engine: sa.Engine, name: str) -> int:
    with engine.connect() as conn:
        return conn.scalar(sa.select(sa.func.count()).select_from(table(name))) or 0


def note(note_id: int, title: str) -> dict[str, object]:
    return {
        "id": note_id,
        "rom_id": 41,
        "user_id": 5,
        "title": title,
        "content": "ドラゴン",
    }


def test_source_url_defaults_to_the_postgresql_port():
    url = source_url(
        {
            "MIGRATE_FROM_DB_DRIVER": "postgresql",
            "MIGRATE_FROM_DB_HOST": "db",
            "MIGRATE_FROM_DB_USER": "u",
            "MIGRATE_FROM_DB_PASSWD": "p",
        }
    )

    assert (url.drivername, url.port) == ("postgresql+psycopg", 5432)


@needs_both_engines
def test_a_round_trip_through_mariadb_changes_nothing(source, target, spare):
    channels, snapshots = table("channels"), table("snapshots")
    channel_id = uuid.uuid7()
    stamp = datetime(2024, 3, 1, 8, 30)
    with source.begin() as conn:
        conn.exec_driver_sql(
            "UPDATE roms SET manual_metadata = NULL, moby_metadata = 'null'"
        )
        conn.execute(
            sa.insert(channels),
            [
                {
                    "id": channel_id,
                    "user_id": 5,
                    "target_file_name": "a.sfc",
                    "target_file_size": 1,
                    "label": "run",
                }
            ],
        )
        conn.execute(
            sa.insert(snapshots),
            [
                {
                    "id": 9,
                    "user_id": 5,
                    "kind": "ARCHIVAL",
                    "digest": "d",
                    "channel_id": channel_id,
                    "updated_at": stamp,
                }
            ],
        )
        conn.execute(
            sa.update(channels).values(current_snapshot_id=9, updated_at=stamp)
        )
    runner.migrate(source, target)

    outcome = runner.migrate(target, spare)

    assert outcome is runner.Outcome.MIGRATED
    with source.connect() as before, spare.connect() as after:
        assert verify_tables(before, after, strip=False) == []
    assert runner.migrate(target, spare) is runner.Outcome.ALREADY_MIGRATED


@needs_both_engines
def test_times_finer_than_mariadb_keeps_do_not_block_the_way_back(
    source, target, spare
):
    runner.migrate(source, target)
    with target.begin() as conn:
        conn.execute(
            sa.update(table("roms")).values(
                updated_at=datetime(2024, 3, 1, 8, 30, 15, 654321, tzinfo=UTC)
            )
        )

    runner.migrate(target, spare)

    with spare.connect() as conn:
        moved = conn.scalar(sa.select(table("roms").c.updated_at))
    assert moved.replace(microsecond=0, tzinfo=None) == datetime(2024, 3, 1, 8, 30, 15)


@needs_both_engines
def test_names_mariadb_cannot_tell_apart_are_reported_before_writing(
    source, target, spare
):
    runner.migrate(source, target)
    with target.begin() as conn:
        conn.execute(
            sa.insert(table("rom_notes")), [note(90, "Boss"), note(91, "boss")]
        )

    with pytest.raises(runner.MigrationRefused, match="rom_notes.*title"):
        runner.migrate(target, spare)

    assert count(spare, "users") == 0


@needs_both_engines
def test_text_too_big_for_mariadb_is_reported_before_writing(source, target, spare):
    runner.migrate(source, target)
    with target.begin() as conn:
        conn.execute(sa.update(table("roms")).values(summary="é" * 40_000))

    with pytest.raises(runner.MigrationRefused, match="roms.summary"):
        runner.migrate(target, spare)

    assert count(spare, "users") == 0


@needs_both_engines
def test_every_row_arrives_with_its_id_and_the_next_id_follows(source, target):
    outcome = runner.migrate(source, target)

    assert outcome is runner.Outcome.MIGRATED
    roms = table("roms")
    with target.begin() as conn:
        row = conn.execute(sa.select(roms.c.id, roms.c.name)).one()
        new_id = conn.scalar(
            sa.insert(table("platforms"))
            .values(slug="nes", fs_slug="nes", name="NES")
            .returning(table("platforms").c.id)
        )
    assert tuple(row) == (41, "Pokémon ドラゴン")
    assert new_id == 8
    assert count(target, "roms_facets") == 1


@needs_both_engines
def test_notes_and_their_owners_move(source, target):
    runner.migrate(source, target)

    with target.connect() as conn:
        assert conn.scalar(sa.select(table("rom_notes").c.content)) == "old note"
        assert conn.scalar(sa.select(table("rom_user").c.id)) == 6


@needs_both_engines
def test_rows_that_point_at_each_other_keep_their_links_and_timestamps(source, target):
    channels, snapshots = table("channels"), table("snapshots")
    channel_id = uuid.uuid7()
    stamp = datetime(2024, 3, 1, 8, 30)
    snapshot = {"user_id": 5, "kind": "ARCHIVAL", "digest": "d", "updated_at": stamp}
    with source.begin() as conn:
        conn.execute(
            sa.insert(channels),
            [
                {
                    "id": channel_id,
                    "user_id": 5,
                    "target_file_name": "pokemon.sfc",
                    "target_file_size": 1,
                    "label": "run",
                }
            ],
        )
        conn.execute(sa.insert(snapshots), [snapshot | {"id": 9}])
        conn.execute(
            sa.insert(snapshots),
            [snapshot | {"id": 2, "parent_snapshot_id": 9, "channel_id": channel_id}],
        )
        conn.execute(
            sa.update(channels).values(current_snapshot_id=2, updated_at=stamp)
        )

    runner.migrate(source, target)

    with target.connect() as conn:
        child = conn.execute(
            sa.select(snapshots.c.parent_snapshot_id, snapshots.c.updated_at).where(
                snapshots.c.id == 2
            )
        ).one()
        current = conn.scalar(sa.select(channels.c.current_snapshot_id))
    assert child.parent_snapshot_id == 9
    assert child.updated_at.replace(tzinfo=None) == stamp
    assert current == 2


@needs_both_engines
def test_a_second_run_leaves_the_migrated_database_alone(source, target):
    runner.migrate(source, target)
    with target.begin() as conn:
        conn.execute(sa.update(table("roms")).values(name="Renamed after the move"))

    outcome = runner.migrate(source, target)

    assert outcome is runner.Outcome.ALREADY_MIGRATED
    with target.connect() as conn:
        assert conn.scalar(sa.select(table("roms").c.name)) == "Renamed after the move"


@needs_both_engines
def test_a_database_with_its_own_users_is_never_overwritten(source, target):
    with target.begin() as conn:
        conn.execute(
            sa.insert(table("users")),
            [{"id": 1, "username": "keep", "hashed_password": "x", "role": "admin"}],
        )

    with pytest.raises(runner.MigrationRefused, match="already holds"):
        runner.migrate(source, target)

    with target.connect() as conn:
        assert conn.scalars(sa.select(table("users").c.username)).all() == ["keep"]


@needs_both_engines
def test_a_nul_character_is_reported_before_anything_is_written(source, target):
    with source.begin() as conn:
        conn.execute(sa.update(table("roms")).values(summary="bad\x00text"))

    with pytest.raises(runner.MigrationRefused, match="roms.*41"):
        runner.migrate(source, target)

    assert count(target, "roms") == 0
    assert runner.migrate(source, target, strip=True) is runner.Outcome.MIGRATED


@needs_both_engines
def test_a_failed_verification_commits_nothing(source, target, monkeypatch):
    monkeypatch.setattr(runner, "verify_tables", lambda *_, **__: ["roms differs"])

    with pytest.raises(runner.MigrationRefused, match="roms differs"):
        runner.migrate(source, target)

    assert count(target, "roms") == 0
    assert count(target, "users") == 0


@needs_both_engines
def test_ratings_each_database_averages_for_itself_do_not_block(source, target):
    with source.begin() as conn:
        conn.execute(
            sa.update(table("roms")).values(
                igdb_metadata={"total_rating": "91.41"},
                moby_metadata={"moby_score": "9.1"},
                ss_metadata={"ss_score": "9.1"},
                launchbox_metadata={"community_rating": 9.1},
            )
        )

    assert runner.migrate(source, target) is runner.Outcome.MIGRATED


@needs_both_engines
def test_a_null_and_a_json_null_each_stay_what_they_were(source, target):
    with source.begin() as conn:
        conn.exec_driver_sql(
            "UPDATE roms SET manual_metadata = NULL, moby_metadata = 'null'"
        )

    runner.migrate(source, target)

    with target.connect() as conn:
        row = conn.exec_driver_sql(
            "SELECT manual_metadata IS NULL, moby_metadata::text FROM roms"
        ).one()
    assert tuple(row) == (True, "null")


@needs_both_engines
def test_stripping_reaches_inside_a_json_value(source, target):
    with source.begin() as conn:
        conn.execute(
            sa.update(table("roms")).values(igdb_metadata={"summary": "bad\x00text"})
        )

    runner.migrate(source, target, strip=True)

    with target.connect() as conn:
        assert conn.scalar(sa.select(table("roms").c.igdb_metadata)) == {
            "summary": "badtext"
        }


def test_a_driver_error_ends_the_command_without_echoing_row_data(monkeypatch, caplog):
    def fail(action: str, *, confirm: bool) -> None:
        raise psycopg.DataError("invalid input\nCONTEXT: a user's row")

    monkeypatch.setattr(commands, "run", fail)

    assert commands.execute("run", confirm=False) == 1
    assert "invalid input" in caplog.text
    assert "a user's row" not in caplog.text


@pytest.fixture
def fresh_database(target: sa.Engine) -> Iterator[str]:
    name = f"{target.url.database}_fresh"
    admin = target.execution_options(isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        conn.exec_driver_sql(f"DROP DATABASE IF EXISTS {name}")
        conn.exec_driver_sql(f"CREATE DATABASE {name}")
    yield name
    with admin.connect() as conn:
        conn.exec_driver_sql(f"DROP DATABASE IF EXISTS {name} WITH (FORCE)")


@needs_both_engines
def test_a_run_leaves_the_files_on_disk_where_they_are(
    source, target, fresh_database, tmp_path
):
    kept = tmp_path / "resources" / "collections" / "1" / "cover.png"
    kept.parent.mkdir(parents=True)
    kept.write_bytes(b"art")
    env = dict(os.environ)
    for prefix, url in (("MIGRATE_FROM_DB_", source.url), ("DB_", target.url)):
        env[prefix + "HOST"] = str(url.host)
        env[prefix + "PORT"] = str(url.port)
        env[prefix + "USER"] = str(url.username)
        env[prefix + "PASSWD"] = str(url.password)
        env[prefix + "NAME"] = str(url.database)
    env.update(
        DB_NAME=fresh_database,
        ROMM_DB_DRIVER="postgresql",
        ROMM_BASE_PATH=str(tmp_path),
        MIGRATE_FROM_DB_DRIVER="mariadb",
    )

    done = subprocess.run(  # nosec B603
        [sys.executable, "-m", "tools.db_migration", "run", "--yes"],
        cwd=Path(__file__).resolve().parents[2],
        env=env,
        capture_output=True,
        text=True,
    )

    assert done.returncode == 0, done.stderr[-2000:]
    assert kept.read_bytes() == b"art"
    assert not (tmp_path / "resources" / "roms").exists()
    assert f"DB_NAME={fresh_database}" in done.stdout
    assert "ROMM_DB_DRIVER=postgresql" in done.stdout
    assert str(target.url.password) not in done.stdout


RECORD_WRITES = """
import os, sys

WRITING = os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_APPEND
log = os.open(os.environ["WRITE_LOG"], os.O_WRONLY | os.O_APPEND | os.O_CREAT)


def record(event, args):
    if event == "open" and isinstance(args[0], str) and args[2] & WRITING:
        os.write(log, (args[0] + "\\n").encode())


sys.addaudithook(record)
"""


@needs_both_engines
def test_a_whole_run_opens_no_file_for_writing(
    source, target, fresh_database, tmp_path
):
    (tmp_path / "sitecustomize.py").write_text(RECORD_WRITES)
    log, control = tmp_path / "written.log", tmp_path / "control"
    scratch = tmp_path / "scratch"
    scratch.mkdir()
    env = dict(os.environ)
    for prefix, url in (("MIGRATE_FROM_DB_", source.url), ("DB_", target.url)):
        env[prefix + "HOST"] = str(url.host)
        env[prefix + "PORT"] = str(url.port)
        env[prefix + "USER"] = str(url.username)
        env[prefix + "PASSWD"] = str(url.password)
        env[prefix + "NAME"] = str(url.database)
    env.update(
        DB_NAME=fresh_database,
        ROMM_DB_DRIVER="postgresql",
        MIGRATE_FROM_DB_DRIVER="mariadb",
        PYTHONDONTWRITEBYTECODE="1",
        PYTHONPATH=str(tmp_path),
        WRITE_LOG=str(log),
        TMPDIR=str(scratch),
    )
    backend = Path(__file__).resolve().parents[2]
    write = f"open({str(control)!r}, 'w').close()"

    subprocess.run([sys.executable, "-c", write], env=env, check=True)  # nosec B603
    done = subprocess.run(  # nosec B603
        [sys.executable, "-m", "tools.db_migration", "run", "--yes"],
        cwd=backend,
        env=env,
        capture_output=True,
        text=True,
    )

    assert done.returncode == 0, done.stderr[-2000:]
    written = set(log.read_text().splitlines())
    assert str(control) in written
    others = [Path(path) for path in written - {os.devnull, str(control)}]
    assert all(path.is_relative_to(scratch) for path in others), others
    probe_length = 8
    assert all(
        path.name == "config.yml" or len(path.name) == probe_length for path in others
    ), others
    assert not list(scratch.iterdir())


@needs_both_engines
def test_a_difference_names_the_table_row_and_column(source, target):
    runner.migrate(source, target)
    with target.begin() as conn:
        conn.execute(sa.update(table("roms")).values(name="Changed"))

    with source.connect() as src, target.connect() as dst:
        differences = verify_tables(src, dst, strip=False)

    assert any(
        line.startswith("roms differs") and "id 41: name" in line
        for line in differences
    )


@needs_both_engines
@pytest.mark.parametrize(
    ("change", "reason"),
    [({"password": "wrong"}, "Access denied"), ({"database": "nope"}, "nope")],
)
def test_a_login_the_server_rejects_fails_at_once(source, caplog, change, reason):
    rejected = sa.create_engine(source.url.set(**change))

    with pytest.raises(sa.exc.DBAPIError, match=reason):
        with runner.read_only(rejected):
            pass

    assert "Cannot" not in caplog.text and "Waiting" not in caplog.text


def test_an_unreachable_server_is_retried_and_the_reason_shown(monkeypatch, caplog):
    monkeypatch.setattr(runner, "CONNECT_ATTEMPTS", 2)
    monkeypatch.setattr(runner, "CONNECT_WAIT_SECONDS", 0.0)
    nowhere = sa.create_engine("mariadb+mariadbconnector://u:p@127.0.0.1:1/romm")

    with pytest.raises(sa.exc.OperationalError):
        with runner.read_only(nowhere):
            pass

    assert "(1/2): " in caplog.text
    assert "connect" in caplog.text.lower()


@needs_both_engines
def test_a_source_that_is_not_a_romm_database_names_the_setting(source, target):
    elsewhere = sa.create_engine(source.url.set(database="mysql"))

    with pytest.raises(runner.MigrationRefused, match="MIGRATE_FROM_DB_NAME"):
        runner.migrate(elsewhere, target)


@needs_both_engines
@pytest.mark.parametrize(
    ("revision", "told"),
    [
        ("0058_roms_metadata_launchbox", r"\d+ migrations behind.*Back up"),
        ("9999_from_the_future", "does not know.*newer"),
    ],
)
def test_the_refusal_says_whether_the_source_is_behind_or_unknown(
    source, target, revision, told
):
    with source.begin() as conn:
        conn.execute(
            sa.text("UPDATE alembic_version SET version_num = :r"), {"r": revision}
        )

    with pytest.raises(runner.MigrationRefused, match=told):
        runner.migrate(source, target)


@needs_both_engines
def test_a_source_missing_a_table_is_named(source, target):
    with source.begin() as conn:
        conn.exec_driver_sql("RENAME TABLE sync_sessions TO sync_sessions_gone")
    try:
        with pytest.raises(runner.MigrationRefused, match="sync_sessions.*missing"):
            runner.migrate(source, target)
    finally:
        with source.begin() as conn:
            conn.exec_driver_sql("RENAME TABLE sync_sessions_gone TO sync_sessions")


@needs_both_engines
def test_a_source_on_an_older_schema_is_refused(source, target):
    with source.begin() as conn:
        conn.exec_driver_sql(
            "UPDATE alembic_version SET version_num = '0058_roms_metadata_launchbox'"
        )

    with pytest.raises(runner.MigrationRefused, match="start RomM .* on MariaDB"):
        runner.migrate(source, target)

    assert count(target, "users") == 0


def statuses(report):
    return {check.name: check.status for check in report.checks}


@needs_both_engines
def test_the_doctor_passes_a_good_source_and_an_empty_target(source, target):
    report = doctor.examine(source.url, target.url, "romm-migrate")

    assert report.ready, report.checks
    assert report.next_step.startswith("romm-migrate run")


@needs_both_engines
def test_the_doctor_asks_for_the_new_database(source):
    report = doctor.examine(source.url, None, "romm-migrate")

    assert statuses(report)["new database"] == "todo"
    assert "--to postgresql://" in report.next_step


@needs_both_engines
def test_the_doctor_blocks_an_old_schema_and_a_rejected_login(source, target):
    with source.begin() as conn:
        conn.exec_driver_sql(
            "UPDATE alembic_version SET version_num = " "'0058_roms_metadata_launchbox'"
        )
    behind = doctor.examine(source.url, target.url, "romm-migrate")
    wrong = doctor.examine(
        source.url.set(password="not-it"), target.url, "romm-migrate"
    )

    assert statuses(behind)["version"] == "blocked"
    assert "migrations behind" in doctor.render(behind)
    assert statuses(wrong)["old database"] == "blocked"
    assert "Access denied" in doctor.render(wrong)
    assert "not-it" not in doctor.render(wrong) + doctor.as_json(wrong)


@needs_both_engines
def test_the_doctor_will_not_write_over_a_target_that_holds_data(source, target):
    runner.migrate(source, target)

    report = doctor.examine(source.url, target.url, "romm-migrate")

    assert statuses(report)["new database"] == "blocked"

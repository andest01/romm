import os
import subprocess  # nosec B404
import sys
import tempfile
from typing import TYPE_CHECKING

from .settings import ENGINE_NAMES, MigrationConfigError, source_url

if TYPE_CHECKING:
    import sqlalchemy as sa


def upgrade_target() -> None:
    from . import progress, schema

    backend = schema.ALEMBIC_FOLDER.parent
    command = [sys.executable, "-m", "alembic", "-c", str(backend / "alembic.ini")]
    with tempfile.TemporaryDirectory() as empty_base:
        done = subprocess.run(  # nosec B603
            [*command, "upgrade", "head"],
            cwd=backend,
            env={**os.environ, "ROMM_BASE_PATH": empty_base},
            capture_output=True,
            text=True,
        )
    if done.returncode:
        for line in done.stderr.strip().splitlines()[-15:]:
            progress.error(line)
        raise MigrationConfigError("Could not build RomM's tables in the new database")


def target_name() -> str:
    from config import ROMM_DB_DRIVER

    return ENGINE_NAMES.get(ROMM_DB_DRIVER, "The target")


def agreed(source: str, target: str) -> bool:
    if not sys.stdin.isatty():
        raise MigrationConfigError("Add --yes to copy without being asked")
    answer = input(f"Stop RomM first. Copy {source} into {target}? [y/N] ")
    return answer.strip().lower() in ("y", "yes")


def run(action: str, *, confirm: bool = False) -> None:
    import sqlalchemy as sa

    from utils import safe_str_to_bool
    from utils.database import get_db_url

    from . import progress, runner
    from .checks import preflight
    from .doctor import where
    from .transfer import verify_tables

    strip = safe_str_to_bool(os.environ.get("MIGRATE_STRIP_NUL"))
    source = sa.create_engine(source_url(os.environ), hide_parameters=True)
    shown_source = source.url.render_as_string(hide_password=True)
    progress.info(f"Source: {shown_source}")

    if action == "check":
        with runner.read_only(source) as src:
            if problems := preflight(src, strip=strip):
                raise runner.MigrationRefused(problems)
        progress.info("The source can be migrated. Nothing was written")
        return

    target = sa.create_engine(get_db_url(), hide_parameters=True)
    shown_target = target.url.render_as_string(hide_password=True)
    progress.info(f"Target: {shown_target}")

    if action == "verify":
        with runner.read_only(source) as src, target.connect() as dst:
            if problems := verify_tables(src, dst, strip=strip):
                raise runner.MigrationRefused(problems)
        progress.info("Both databases hold the same rows")
        return

    if confirm and not agreed(where(source.url), where(target.url)):
        raise runner.MigrationRefused(["You chose not to copy"])

    upgrade_target()
    if runner.migrate(source, target, strip=strip) is runner.Outcome.ALREADY_MIGRATED:
        progress.info(
            "Already migrated, so nothing was copied. You can remove the MIGRATE_FROM_DB_* settings"
        )
        return
    progress.info(
        "Migration complete and verified. The source database was only read, "
        "so keep it until you are satisfied"
    )
    print(next_settings(target.url))


def next_settings(url: "sa.URL") -> str:
    return f"""
Now change these settings in .env, then start RomM:
  ROMM_DB_DRIVER={url.get_backend_name()}
  DB_HOST={url.host}
  DB_PORT={url.port}
  DB_NAME={url.database}
  DB_USER={url.username}
  DB_PASSWD=<the password for {url.username}>
If you set any MIGRATE_FROM_DB_* settings, remove them."""


def examine(name: str, *, as_json: bool) -> int:
    from utils.database import get_db_url

    from . import doctor

    try:
        source = source_url(os.environ)
    except MigrationConfigError:
        source = None

    target = get_db_url() if os.environ.get("DB_HOST") else None
    if target is not None and source is not None:
        place = ("host", "port", "database")
        if all(getattr(source, p) == getattr(target, p) for p in place):
            target = None

    report = doctor.examine(source, target, name)
    print(doctor.as_json(report) if as_json else doctor.render(report))
    return 0 if report.ready else 1


def execute(action: str, *, confirm: bool) -> int:
    import psycopg
    import sqlalchemy as sa

    from . import progress, runner

    try:
        run(action, confirm=confirm)
    except MigrationConfigError as exc:
        progress.error(str(exc))
        return 2
    except runner.MigrationRefused as exc:
        for problem in exc.problems:
            progress.error(problem)
        progress.error(f"Migration stopped. {target_name()} was left as it was")
        return 1
    except (sa.exc.SQLAlchemyError, psycopg.Error) as exc:
        reason = str(exc).partition("\nCONTEXT:")[0]
        progress.error(f"Database error: {type(exc).__name__}: {reason}")
        progress.error(f"Migration stopped. {target_name()} was left as it was")
        return 1
    return 0

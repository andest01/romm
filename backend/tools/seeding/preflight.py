import argparse
import os
from pathlib import Path

from alembic.script import ScriptDirectory
from sqlalchemy import inspect, select, text
from tools.seeding.database import table
from tools.seeding.problems import SeedError

from handler.database.base_handler import sync_engine

ALEMBIC_FOLDER = Path(__file__).resolve().parents[2] / "alembic"
LIBRARY_MARKER = ".romm-seed"


def head_revision() -> str:
    head = ScriptDirectory(str(ALEMBIC_FOLDER)).get_current_head()
    assert head
    return head


def database() -> None:
    with sync_engine.connect() as conn:
        revision = None
        if inspect(conn).has_table("alembic_version"):
            revision = conn.scalar(text("SELECT version_num FROM alembic_version"))
    head = head_revision()
    if revision != head:
        raise SeedError(
            "old-schema",
            f"The database is at revision {revision or 'none'} and this code is at {head}",
            "Run 'uv run alembic upgrade head', or switch to the branch that made "
            "this database",
        )


def unused_devices(device_ids: list[str], seed: int) -> None:
    devices = table("devices")
    with sync_engine.connect() as conn:
        taken = conn.scalar(
            select(devices.c.id).where(devices.c.id.in_(device_ids)).limit(1)
        )
    if taken:
        raise SeedError(
            "already-seeded",
            f"This database was already seeded with --seed {seed}",
            "Pass --wipe to replace it, or another --seed to add to it",
        )


def folder(flag: str, path: str) -> None:
    nearest = Path(path).resolve()
    while not nearest.exists():
        nearest = nearest.parent
    if not nearest.is_dir() or not os.access(nearest, os.W_OK):
        problem = "is not a folder" if not nearest.is_dir() else "is not writable"
        raise SeedError(
            "folder",
            f"{nearest} {problem}",
            f"Pass {flag} with a folder you can write to",
        )


def library_is_ours(path: str) -> bool:
    root = Path(path)
    return (root / LIBRARY_MARKER).is_file() or not any(
        entry.is_symlink() or not entry.is_dir() for entry in root.rglob("*")
    )


def claim_library(path: str) -> None:
    if library_is_ours(path):
        Path(path).mkdir(parents=True, exist_ok=True)
        (Path(path) / LIBRARY_MARKER).touch()


def check(args: argparse.Namespace) -> None:
    if args.dry_run:
        return
    database()
    if args.images:
        folder("--resources-path", args.resources_path)
    if args.files:
        folder("--assets-path", args.assets_path)
        folder("--library-path", args.library_path)
        if not args.force and not library_is_ours(args.library_path):
            raise SeedError(
                "library-not-empty",
                f"{args.library_path} holds files the seeder did not put there",
                "Pass --library-path with an empty folder, --no-files to write none, "
                "or --force to add stub games beside yours",
            )

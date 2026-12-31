import uuid
from collections.abc import Mapping
from typing import Any

from sqlalchemy import Connection, select

from islands.snapshots.content.file_key import FileKey
from islands.snapshots.content.manifest import SaveEntry, snapshot_digest
from models.rom import RomFile, RomFileCategory
from models.snapshot import SnapshotKind


def game_file_keys(conn: Connection) -> dict[int, FileKey]:
    """The channel key of each ROM's first game file."""
    keys: dict[int, FileKey] = {}
    for file in conn.execute(
        select(
            RomFile.rom_id,
            RomFile.sha1_hash,
            RomFile.file_name,
            RomFile.file_size_bytes,
        )
        .where(RomFile.category == RomFileCategory.GAME)
        .order_by(RomFile.id)
    ).all():
        keys.setdefault(
            file.rom_id,
            FileKey(file.sha1_hash, file.file_name, file.file_size_bytes),
        )
    return keys


def save_entry(save: Mapping[str, Any]) -> SaveEntry:
    """The digest's view of a save row."""
    return SaveEntry(save["content_hash"], save["shape"], save["format"])


def channel_row(
    channel_id: uuid.UUID,
    user_id: int,
    rom_id: int,
    platform_id: int,
    file_key: FileKey,
    label: str,
    is_public: bool,
) -> dict[str, Any]:
    return {
        "id": channel_id,
        "user_id": user_id,
        "rom_id": rom_id,
        "platform_id": platform_id,
        **file_key.channel_columns(),
        "label": label,
        "is_public": is_public,
        "is_hardcore": False,
    }


def snapshot_row(
    snapshot_id: int,
    channel_id: uuid.UUID,
    parent_id: int | None,
    save: Mapping[str, Any],
    file_key: FileKey,
    bank: dict[str, dict[str, str]],
    kind: SnapshotKind = SnapshotKind.CHANNEL,
) -> dict[str, Any]:
    return {
        "id": snapshot_id,
        "user_id": save["user_id"],
        "author_user_id": save["user_id"],
        "rom_id": save["rom_id"],
        "channel_id": channel_id,
        "parent_snapshot_id": parent_id,
        "kind": kind,
        "is_public": False,
        "save_id": save["id"],
        "digest": snapshot_digest(save_entry(save), bank),
        "rom_sha1": file_key.sha1,
        "is_hardcore": False,
        "emulator": save["emulator"],
        "origin_device_id": save["origin_device_id"],
    }

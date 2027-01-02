"""Keeps `games` and `rom_sibling_groups` in step with `rom_identity_keys`."""

from collections.abc import Callable, Collection, Iterable, Iterator
from itertools import batched
from typing import Any, Final

from sqlalchemy import Insert, Row, delete, func, select, tuple_, update
from sqlalchemy.dialects import mysql as sa_mysql
from sqlalchemy.dialects import postgresql as sa_pg
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement

from models.platform import Platform
from models.rom import Game, GameRom, Rom, RomIdentityKey, RomSiblingGroup
from utils.database import is_postgresql
from utils.sibling_groups import sibling_groups

IdentityKey = tuple[int, int, str]

# The most parameters a single IN list carries.
_CHUNK_SIZE: Final = 500

_KEY_COLUMNS = (
    RomIdentityKey.provider,
    RomIdentityKey.platform_id,
    RomIdentityKey.provider_id,
)


def sibling_group_key() -> ColumnElement[int]:
    """The id a ROM's versions share. Requires an outer join to `RomSiblingGroup`."""
    return func.coalesce(RomSiblingGroup.group_id, Rom.id)


def group_keys(
    session: Session, rom_ids: Collection[int], *, present_only: bool = False
) -> dict[int, int]:
    """Return each ROM's `sibling_group_key`, skipping ROMs off disk when `present_only`."""
    query = select(Rom.id, sibling_group_key()).outerjoin(
        RomSiblingGroup, RomSiblingGroup.rom_id == Rom.id
    )
    if present_only:
        query = query.where(Rom.missing_from_fs.is_(False))
    keys: dict[int, int] = {}
    for chunk in batched(rom_ids, _CHUNK_SIZE, strict=False):
        keys.update(
            (rom_id, group_key)
            for rom_id, group_key in session.execute(
                query.where(Rom.id.in_(chunk))
            ).all()
        )
    return keys


def lock_platforms(session: Session, platform_ids: Iterable[int]) -> None:
    """Make other writers that merge or split games on these platforms wait."""
    # A game never spans platforms. In id order, so two writers can't deadlock.
    with session.no_autoflush:
        session.execute(
            select(Platform.id)
            .where(Platform.id.in_(set(platform_ids)))
            .order_by(Platform.id)
            .with_for_update(key_share=True)
        ).all()


def lock_platforms_of(session: Session, rom_ids: Collection[int]) -> None:
    """Lock every platform that holds one of `rom_ids`."""
    platform_ids: set[int] = set()
    for chunk in batched(rom_ids, _CHUNK_SIZE, strict=False):
        platform_ids.update(
            session.scalars(
                select(Rom.platform_id).where(Rom.id.in_(chunk)).distinct()
            ).all()
        )
    lock_platforms(session, platform_ids)


def group_members(session: Session, rom_ids: Collection[int]) -> set[int]:
    """Return `rom_ids` plus every ROM currently in a game with one of them."""
    members = set(rom_ids)
    for chunk in batched(rom_ids, _CHUNK_SIZE, strict=False):
        group_ids = select(RomSiblingGroup.group_id).where(
            RomSiblingGroup.rom_id.in_(chunk)
        )
        members.update(
            session.scalars(
                select(RomSiblingGroup.rom_id).where(
                    RomSiblingGroup.group_id.in_(group_ids)
                )
            ).all()
        )
        game_ids = select(GameRom.game_id).where(GameRom.rom_id.in_(chunk))
        members.update(
            session.scalars(
                select(GameRom.rom_id).where(GameRom.game_id.in_(game_ids))
            ).all()
        )
    return members


def regroup(session: Session, rom_ids: Collection[int]) -> None:
    """Recompute the groups of `rom_ids` after their identity keys changed."""
    lock_platforms_of(session, rom_ids)
    # Their current groups too, since a ROM that lost a key can split the one it left.
    visited = group_members(session, rom_ids)
    frontier = set(visited)
    seen_keys: set[IdentityKey] = set()
    key_rows: list[tuple[int, IdentityKey]] = []

    while frontier:
        new_keys = {
            key for _, key in _key_rows(session, frontier, RomIdentityKey.rom_id.in_)
        } - seen_keys
        seen_keys |= new_keys
        holders = list(_key_rows(session, new_keys, tuple_(*_KEY_COLUMNS).in_))
        key_rows.extend(holders)
        frontier = {rom_id for rom_id, _ in holders} - visited
        visited |= frontier

    groups = sibling_groups(key_rows)
    _write(session, groups, scope=visited)
    _place_in_games(session, groups, scope=visited)


def rebuild(session: Session, platform_ids: Collection[int] | None = None) -> None:
    """Recompute the groups on `platform_ids` (every platform when None) from scratch."""
    lock_platforms(
        session,
        (
            session.scalars(select(Platform.id)).all()
            if platform_ids is None
            else platform_ids
        ),
    )
    query = select(RomIdentityKey.rom_id, *_KEY_COLUMNS)
    scope: Collection[int] | None = None
    if platform_ids is not None:
        # Keys carry their platform, so no group spans two platforms.
        query = query.where(RomIdentityKey.platform_id.in_(platform_ids))
        scope = session.scalars(
            select(Rom.id).where(Rom.platform_id.in_(platform_ids))
        ).all()
    rows = session.execute(query).all()
    groups = sibling_groups(_as_key_rows(rows))
    _write(session, groups, scope=scope)
    _place_in_games(session, groups, scope=scope)


def _key_rows(
    session: Session,
    values: Iterable[Any],
    matches: Callable[[tuple[Any, ...]], ColumnElement[bool]],
) -> Iterator[tuple[int, IdentityKey]]:
    """The key rows `matches` selects, querying `values` a chunk at a time."""
    for chunk in batched(values, _CHUNK_SIZE, strict=False):
        yield from _as_key_rows(
            session.execute(
                select(RomIdentityKey.rom_id, *_KEY_COLUMNS).where(matches(chunk))
            ).all()
        )


def _as_key_rows(
    rows: Iterable[Row[int, int, int, str]],
) -> Iterator[tuple[int, IdentityKey]]:
    for rom_id, provider, platform_id, provider_id in rows:
        yield rom_id, (provider, platform_id, provider_id)


def _write(
    session: Session, groups: dict[int, int], *, scope: Collection[int] | None
) -> None:
    """Store `groups` for the ROMs in `scope` (every ROM when `scope` is None)."""
    # Only the rows that changed are written, so a rescan that moves nothing
    # takes no row locks.
    stored_query = select(RomSiblingGroup.rom_id, RomSiblingGroup.group_id)
    stored: dict[int, int] = {}
    if scope is None:
        stored = {
            rom_id: group_id for rom_id, group_id in session.execute(stored_query).all()
        }
    else:
        for chunk in batched(scope, _CHUNK_SIZE, strict=False):
            stored.update(
                (rom_id, group_id)
                for rom_id, group_id in session.execute(
                    stored_query.where(RomSiblingGroup.rom_id.in_(chunk))
                ).all()
            )

    # Sorted, so two writers lock shared rows in the same order.
    stale = sorted(rom_id for rom_id in stored if rom_id not in groups)
    fresh = [
        {"rom_id": rom_id, "group_id": group_id}
        for rom_id, group_id in sorted(groups.items())
        if stored.get(rom_id) != group_id
    ]

    for chunk in batched(stale, _CHUNK_SIZE, strict=False):
        session.execute(
            delete(RomSiblingGroup).where(RomSiblingGroup.rom_id.in_(chunk))
        )
    for rows in batched(fresh, _CHUNK_SIZE, strict=False):
        session.execute(_upsert(session, list(rows)))


def _place_in_games(
    session: Session, groups: dict[int, int], *, scope: Collection[int] | None
) -> None:
    """Give each group one game and each other ROM its own, moving as few as possible."""
    stored_query = select(GameRom.rom_id, Rom.platform_id, GameRom.game_id).join(
        Rom, Rom.id == GameRom.rom_id
    )
    if scope is None:
        rows = list(session.execute(stored_query).all())
    else:
        rows = [
            row
            for chunk in batched(scope, _CHUNK_SIZE, strict=False)
            for row in session.execute(
                stored_query.where(GameRom.rom_id.in_(chunk))
            ).all()
        ]
    platform_of = {rom_id: platform_id for rom_id, platform_id, _ in rows}
    game_of = {rom_id: game_id for rom_id, _, game_id in rows}
    versions: dict[int, list[int]] = {}
    for rom_id in sorted(game_of):
        versions.setdefault(groups.get(rom_id, rom_id), []).append(rom_id)

    taken: set[int] = set()
    for rom_ids in versions.values():
        free = {game_of[rom_id] for rom_id in rom_ids} - taken
        game_id = min(free) if free else _new_game(session, platform_of[rom_ids[0]])
        taken.add(game_id)
        moving = [rom_id for rom_id in rom_ids if game_of[rom_id] != game_id]
        for chunk in batched(moving, _CHUNK_SIZE, strict=False):
            session.execute(
                update(GameRom)
                .where(GameRom.rom_id.in_(chunk))
                .values(game_id=game_id)
                .execution_options(synchronize_session=False)
            )


def _new_game(session: Session, platform_id: int) -> int:
    # Empty until its first ROM moves in, which names it.
    game = Game(platform_id=platform_id, name_sort_key="")
    session.add(game)
    session.flush()
    return game.id


def _upsert(session: Session, rows: list[dict[str, int]]) -> Insert:
    """Insert `rows`, moving a row another writer committed since this one read it."""
    if is_postgresql(session.get_bind()):
        pg_insert = sa_pg.insert(RomSiblingGroup).values(rows)
        return pg_insert.on_conflict_do_update(
            index_elements=["rom_id"],
            set_={"group_id": pg_insert.excluded.group_id},
        )
    mysql_insert = sa_mysql.insert(RomSiblingGroup).values(rows)
    return mysql_insert.on_duplicate_key_update(group_id=mysql_insert.inserted.group_id)

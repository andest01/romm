"""Ranks a game's versions, so rank 1 is the one the gallery shows.

`roms_facets` stores each rank. Any commit that can change one is noticed here and its
games are ranked again afterwards, so the code that saves a ROM never has to.
"""

import re
from collections.abc import Collection
from itertools import batched
from typing import Any, Final

from sqlalchemy import (
    Integer,
    Select,
    Update,
    case,
    cast,
    event,
    func,
    inspect,
    literal,
    or_,
    select,
    update,
)
from sqlalchemy.orm import (
    ORMExecuteState,
    QueryableAttribute,
    Session,
    SessionTransaction,
    UOWTransaction,
)
from sqlalchemy.sql.elements import ColumnElement

from config.config_manager import config_manager as cm
from logger.logger import log
from models.base import PRERELEASE_FILENAME_TAGS
from models.rom import Rom, RomFacets, RomSiblingGroup
from utils.sql_dialect import DialectCase

from ..base_handler import sync_session

VERSION_RANK_SOURCE_COLUMNS: Final = frozenset({"fs_name", "fs_name_no_ext", "regions"})

# The most ROMs ranked in one transaction, so a save never waits long for a rank.
_CHUNK_SIZE: Final = 500

_QUEUED_KEY: Final = "version_rank_queued"
_COMMITTED_KEY: Final = "version_rank_committed"


def representative_order(
    *,
    is_main_sibling: ColumnElement[Any] | QueryableAttribute[Any] | None,
    prerelease_rank: ColumnElement[Any],
    region_rank: ColumnElement[Any],
    fs_name_no_ext: ColumnElement[Any] | QueryableAttribute[Any],
    rom_id: ColumnElement[Any] | QueryableAttribute[Any],
) -> list[ColumnElement[Any]]:
    """Order a group's versions by the user's pick, then a full release, then the
    configured region priority, then the filename, then the id.
    """
    order: list[ColumnElement[Any]] = [
        prerelease_rank.asc(),
        region_rank.asc(),
        fs_name_no_ext.asc(),
        # Versions often share a filename stem, and an open tie lets the
        # representative change from one query to the next.
        rom_id.asc(),
    ]
    if is_main_sibling is not None:
        # NULL (no rom_user row) sorts with false, after the picked version.
        order.insert(0, func.coalesce(cast(is_main_sibling, Integer), 0).desc())
    return order


def region_rank() -> ColumnElement[Any]:
    """Rank a rom by where its region sits in the configured region priority.

    Reads the generated scalar rather than the `regions` JSON so the dedup
    window stays inside idx_roms_sibling_cover. Roms whose region is not in the
    list rank last, so a Japan-only release still wins a group of one.
    """
    # Imported here because handler.filesystem and handler.metadata import each
    # other, and reaching filesystem first from this module trips the cycle.
    from handler.filesystem.base_handler import region_ranks_for_priority

    ranks = region_ranks_for_priority(cm.get_config().SCAN_REGION_PRIORITY)
    if not ranks:
        return literal(0)

    return case(
        ranks,
        value=Rom.generated_primary_region,
        else_=max(ranks.values()) + 1,
    )


# "(" then any tag, so "(Demo)", "(Beta 2)" and "(Prototype)" match and a title that
# merely contains "demo" does not.
PRERELEASE_PATTERN = (
    rf"\(({'|'.join(re.escape(tag) for tag in PRERELEASE_FILENAME_TAGS)})"
)


def prerelease_rank() -> ColumnElement[Any]:
    """Rank pre-release dumps after full releases within a sibling group."""
    # The filename: `tags` keeps the dumper's casing and the covering index lacks it.
    # One regex beats a LOWER() per ILIKE on MariaDB; PostgreSQL's ILIKEs are faster.
    is_prerelease = DialectCase(
        postgresql=or_(
            *[Rom.fs_name_no_ext.ilike(f"%({tag}%") for tag in PRERELEASE_FILENAME_TAGS]
        ),
        mysql=Rom.fs_name_no_ext.regexp_match(PRERELEASE_PATTERN, flags="i"),
    )
    return case((is_prerelease, 1), else_=0)


def queue_rank_check(session: Session, rom_ids: Collection[int]) -> None:
    """Rank the games of `rom_ids` again once this transaction commits."""
    session.info.setdefault(_QUEUED_KEY, set()).update(rom_ids)


def repair_wrong_ranks(platform_ids: Collection[int] | None = None) -> int:
    """Rank again every game with a wrong rank on `platform_ids`, or everywhere.

    Returns:
        How many ROMs had a wrong group or rank.
    """
    query = _wrong_ranks()
    if platform_ids is not None:
        query = _wrong_ranks(
            versions=Rom.platform_id.in_(platform_ids),
            facets=RomFacets.platform_id.in_(platform_ids),
        )
    with sync_session() as session:
        wrong = [row.rom_id for row in session.execute(query).all()]
    _rank_again(wrong)
    return len(wrong)


def _rank_again(rom_ids: Collection[int]) -> None:
    for chunk in batched(sorted(rom_ids), _CHUNK_SIZE, strict=False):
        group_ids = select(RomSiblingGroup.group_id).where(
            RomSiblingGroup.rom_id.in_(chunk)
        )
        members = select(RomSiblingGroup.rom_id).where(
            RomSiblingGroup.group_id.in_(group_ids)
        )
        with sync_session() as session:
            versions = {*chunk, *session.scalars(members).all()}
        with sync_session.begin() as session:
            _rank_locked(session, versions)


def _rank_locked(session: Session, rom_ids: Collection[int]) -> None:
    # Two saves of one game take turns here. The lock has to be the first read, since a
    # server left at REPEATABLE READ shows the whole transaction what that read saw.
    session.execute(
        select(RomFacets.rom_id)
        .where(RomFacets.rom_id.in_(rom_ids))
        .order_by(RomFacets.rom_id)
        .with_for_update()
    ).all()
    wrong = _wrong_ranks(
        versions=RomSiblingGroup.group_id.in_(
            select(RomSiblingGroup.group_id).where(RomSiblingGroup.rom_id.in_(rom_ids))
        ),
        facets=RomFacets.rom_id.in_(rom_ids),
    )
    rows = [
        {"rom_id": rom_id, "group_id": group_id, "version_rank": rank}
        for rom_id, group_id, rank in session.execute(wrong).all()
    ]
    if rows:
        session.execute(update(RomFacets), rows)


def _wrong_ranks(
    *,
    versions: ColumnElement[bool] | None = None,
    facets: ColumnElement[bool] | None = None,
) -> Select[int, int | None, int]:
    """The ROMs whose stored group or rank is wrong, with the right ones."""
    ranked_query = select(
        RomSiblingGroup.rom_id,
        RomSiblingGroup.group_id,
        func.row_number()
        .over(
            partition_by=RomSiblingGroup.group_id,
            order_by=representative_order(
                is_main_sibling=None,
                prerelease_rank=prerelease_rank(),
                region_rank=region_rank(),
                fs_name_no_ext=Rom.fs_name_no_ext,
                rom_id=Rom.id,
            ),
        )
        .label("version_rank"),
    ).join(Rom, Rom.id == RomSiblingGroup.rom_id)
    if versions is not None:
        ranked_query = ranked_query.where(versions)
    ranked = ranked_query.subquery()
    version_rank = func.coalesce(ranked.c.version_rank, 1)

    wrong = (
        select(RomFacets.rom_id, ranked.c.group_id, version_rank)
        .outerjoin(ranked, ranked.c.rom_id == RomFacets.rom_id)
        .where(
            or_(
                RomFacets.group_id.is_distinct_from(ranked.c.group_id),
                RomFacets.version_rank != version_rank,
            )
        )
        .order_by(RomFacets.rom_id)
    )
    return wrong if facets is None else wrong.where(facets)


@event.listens_for(Session, "after_flush")
def _notice_saved_objects(session: Session, _: UOWTransaction) -> None:
    changed = [
        rom.id
        for rom in session.dirty
        if isinstance(rom, Rom)
        and any(
            inspect(rom).attrs[column].history.has_changes()
            for column in VERSION_RANK_SOURCE_COLUMNS
        )
    ]
    if changed:
        queue_rank_check(session, changed)


@event.listens_for(Session, "do_orm_execute")
def _notice_update_statements(state: ORMExecuteState) -> None:
    statement = state.statement
    if not isinstance(statement, Update) or state.bind_mapper is not inspect(Rom):
        return
    rows = state.parameters if isinstance(state.parameters, list) else []
    written = {getattr(column, "key", column) for column in statement._values or {}}
    if not VERSION_RANK_SOURCE_COLUMNS.isdisjoint(written.union(*rows)):
        matched = select(Rom.id)
        if rows:
            matched = matched.where(Rom.id.in_([row["id"] for row in rows]))
        elif statement.whereclause is not None:
            matched = matched.where(statement.whereclause)
        queue_rank_check(state.session, state.session.scalars(matched).all())


@event.listens_for(Session, "after_commit")
def _keep_committed_checks(session: Session) -> None:
    if queued := session.info.pop(_QUEUED_KEY, None):
        session.info[_COMMITTED_KEY] = queued


@event.listens_for(Session, "after_rollback")
def _drop_queued_checks(session: Session) -> None:
    if not session.in_nested_transaction():
        session.info.pop(_QUEUED_KEY, None)


@event.listens_for(Session, "after_transaction_end")
def _check_ranks(session: Session, transaction: SessionTransaction) -> None:
    # Later than after_commit, so this session's connection is back in the pool.
    if transaction.parent is not None:
        return
    if rom_ids := session.info.pop(_COMMITTED_KEY, None):
        try:
            _rank_again(rom_ids)
        except Exception:
            # The save itself is stored, and the check at the next start repairs the rank.
            log.exception("Failed to rank the versions of a saved game")

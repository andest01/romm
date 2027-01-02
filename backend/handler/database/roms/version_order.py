"""Orders a game's versions, so the first is the one the gallery shows."""

import re
from typing import Any

from sqlalchemy import Integer, case, cast, func, literal, or_
from sqlalchemy.orm import QueryableAttribute
from sqlalchemy.sql.elements import ColumnElement

from config.config_manager import config_manager as cm
from models.base import PRERELEASE_FILENAME_TAGS
from models.rom import Rom
from utils.sql_dialect import DialectCase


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


def region_rank(
    primary_region: QueryableAttribute[str | None] = Rom.generated_primary_region,
) -> ColumnElement[Any]:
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
        value=primary_region,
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

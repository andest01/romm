from sqlalchemy import delete
from tests.factories import make_rom

from handler.database import db_rom_handler
from handler.database.base_handler import sync_session
from handler.database.roms_handler import DBRomsHandler
from models.platform import Platform
from models.rom import RomFacets, RomSiblingGroup
from tasks.manual.recompute_version_ranks import recompute_version_ranks_task


def _versions() -> list[tuple[int, int | None, int]]:
    with sync_session() as session:
        return [
            (row.rom_id, row.group_id, row.version_rank)
            for row in session.query(RomFacets).order_by(RomFacets.rom_id)
        ]


async def test_a_run_repairs_lost_groups_and_wrong_ranks(platform: Platform, mocker):
    for name in ("Game (USA)", "Game (Japan)", "Game (Europe)"):
        make_rom(platform, name, igdb_id=5)
    make_rom(platform, "Alone", igdb_id=6)
    right = _versions()
    invalidate = mocker.patch.object(DBRomsHandler, "invalidate_filter_values_cache")
    with sync_session.begin() as session:
        session.execute(delete(RomSiblingGroup))
        session.query(RomFacets).update({"group_id": 999, "version_rank": 7})

    assert await recompute_version_ranks_task.run() == {"version_ranks_replaced": 4}

    assert _versions() == right
    invalidate.assert_called_once_with()


async def test_a_run_with_nothing_wrong_writes_nothing(platform: Platform, mocker):
    make_rom(platform, "Game (USA)", igdb_id=5)
    make_rom(platform, "Game (Japan)", igdb_id=5)
    invalidate = mocker.patch.object(DBRomsHandler, "invalidate_filter_values_cache")

    assert await recompute_version_ranks_task.run() == {"version_ranks_replaced": 0}

    invalidate.assert_not_called()
    assert db_rom_handler.rebuild_sibling_groups() == 0

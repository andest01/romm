import threading
import time
from types import SimpleNamespace

import pytest
from sqlalchemy import delete, select, update
from tests.factories import make_rom

from handler.auth.rom_visibility import UNRESTRICTED
from handler.database import db_rom_handler
from handler.database.base_handler import sync_session
from handler.database.roms import sibling_groups, version_rank
from models.platform import Platform
from models.rom import Rom, RomFacets, RomSiblingGroup, RomUser
from models.user import User


def _groups() -> dict[int, int]:
    with sync_session.begin() as session:
        return dict(
            session.execute(
                select(RomSiblingGroup.rom_id, RomSiblingGroup.group_id)
            ).all()
        )


def _ranks() -> dict[int, tuple[int | None, int]]:
    with sync_session.begin() as session:
        return {
            rom_id: (group_id, version_rank)
            for rom_id, group_id, version_rank in session.execute(
                select(RomFacets.rom_id, RomFacets.group_id, RomFacets.version_rank)
            ).all()
        }


def _prefer_regions(mocker, *priority: str) -> None:
    mocker.patch(
        "handler.database.roms.version_rank.cm.get_config",
        return_value=SimpleNamespace(SCAN_REGION_PRIORITY=list(priority)),
    )


def _siblings(rom: Rom) -> list[int]:
    loaded = db_rom_handler.get_rom(rom.id)
    assert loaded is not None
    return sorted(sibling.id for sibling in loaded.sibling_roms)


def _gallery(platform: Platform, user_id: int | None = None) -> list[int]:
    return [
        rom.id
        for rom in db_rom_handler.get_roms_scalar(
            platform_ids=[platform.id],
            order_by="name",
            order_dir="asc",
            group_by_meta_id=True,
            user_id=user_id,
        )
    ]


def _chain(platform: Platform) -> tuple[Rom, Rom, Rom]:
    """IGDB matched `first` and `bridge`, ScreenScraper `bridge` and `last`."""
    first = make_rom(platform, "Chain (USA)", igdb_id=10)
    bridge = make_rom(platform, "Chain (Europe)", igdb_id=10, ss_id=20)
    last = make_rom(platform, "Chain (Japan)", ss_id=20)
    return first, bridge, last


class TestSiblingGroups:
    def test_a_rom_with_no_sibling_has_no_group(self, platform: Platform):
        rom = make_rom(platform, "Alone", igdb_id=1)

        assert rom.id not in _groups()

    def test_a_chain_of_provider_ids_is_one_game(self, platform: Platform):
        first, bridge, last = _chain(platform)

        assert _groups() == {first.id: first.id, bridge.id: first.id, last.id: first.id}
        assert _siblings(first) == sorted([bridge.id, last.id])
        assert _siblings(last) == sorted([first.id, bridge.id])

    def test_a_partial_match_shares_the_card_of_a_full_one(self, platform: Platform):
        """The first non-null id differs (IGDB vs ScreenScraper), the game does not."""
        make_rom(platform, "Partial (USA)", igdb_id=30, ss_id=40)
        make_rom(platform, "Partial (Japan)", ss_id=40)

        assert len(_gallery(platform)) == 1

    def test_the_gallery_card_matches_the_game_page_siblings(self, platform: Platform):
        first, bridge, last = _chain(platform)

        (card,) = _gallery(platform)
        loaded = db_rom_handler.get_rom(card)
        assert loaded is not None
        assert sorted([card, *(s.id for s in loaded.sibling_roms)]) == sorted(
            [first.id, bridge.id, last.id]
        )

    def test_losing_the_bridging_id_splits_the_group(self, platform: Platform):
        first, bridge, last = _chain(platform)

        db_rom_handler.update_rom(bridge.id, {"ss_id": None})

        assert _groups() == {first.id: first.id, bridge.id: first.id}
        assert _siblings(last) == []

    def test_gaining_an_id_joins_two_groups(self, platform: Platform):
        usa = make_rom(platform, "Join (USA)", igdb_id=50)
        europe = make_rom(platform, "Join (Europe)", igdb_id=50)
        japan = make_rom(platform, "Join (Japan)", ss_id=60)
        korea = make_rom(platform, "Join (Korea)", ss_id=60)

        db_rom_handler.update_rom(europe.id, {"ss_id": 60})

        assert set(_groups().values()) == {usa.id}
        assert _siblings(korea) == sorted([usa.id, europe.id, japan.id])

    def test_moving_platform_leaves_the_group(
        self, platform: Platform, other_platform: Platform
    ):
        first, bridge, last = _chain(platform)

        db_rom_handler.update_rom(bridge.id, {"platform_id": other_platform.id})

        assert _groups() == {}
        assert _siblings(first) == []

    def test_deleting_the_bridge_splits_the_rest(self, platform: Platform):
        first, bridge, last = _chain(platform)

        db_rom_handler.delete_rom(bridge.id)

        assert _groups() == {}
        assert sorted(_gallery(platform)) == sorted([first.id, last.id])

    def test_rebuild_repairs_a_stale_group(self, platform: Platform):
        first, bridge, last = _chain(platform)
        with sync_session.begin() as session:
            session.execute(
                delete(RomSiblingGroup).where(RomSiblingGroup.rom_id == last.id)
            )
            session.add(RomSiblingGroup(rom_id=last.id, group_id=last.id))

        db_rom_handler.rebuild_sibling_groups()

        assert _groups() == {first.id: first.id, bridge.id: first.id, last.id: first.id}

    @pytest.mark.leaves_wrong_ranks
    def test_a_platform_rebuild_leaves_other_platforms_alone(
        self, platform: Platform, other_platform: Platform
    ):
        first, bridge, last = _chain(platform)
        usa = make_rom(other_platform, "Other (USA)", igdb_id=10)
        japan = make_rom(other_platform, "Other (Japan)", igdb_id=10)
        with sync_session.begin() as session:
            session.execute(delete(RomSiblingGroup))

        db_rom_handler.rebuild_sibling_groups([platform.id])

        assert _groups() == {first.id: first.id, bridge.id: first.id, last.id: first.id}
        assert usa.id not in _groups() and japan.id not in _groups()

    def test_re_adding_a_rom_regroups_only_when_its_ids_change(
        self, platform: Platform, mocker
    ):
        rom = make_rom(platform, "Readd (USA)", igdb_id=70)
        regroup = mocker.spy(sibling_groups, "regroup")

        make_rom(platform, "Readd (USA) Rev 1", id=rom.id, igdb_id=70)
        assert regroup.call_count == 0

        make_rom(platform, "Readd (USA)", id=rom.id, igdb_id=71)
        assert regroup.call_count == 1

    def test_two_writers_grouping_one_rom_both_commit(self, platform: Platform):
        """The second writer reads before the first commits, then meets its row."""
        existing = make_rom(platform, "Raced (USA)", igdb_id=90)
        first_grouped = threading.Event()
        errors: list[Exception] = []

        def write(name: str, *, after: threading.Event | None) -> None:
            if after is not None:
                after.wait(timeout=5)
            try:
                with sync_session.begin() as session:
                    rom = Rom(
                        platform_id=platform.id,
                        name=name,
                        fs_name=f"{name}.zip",
                        fs_path="roms",
                        igdb_id=90,
                    )
                    session.add(rom)
                    session.flush()
                    sibling_groups.regroup(session, [rom.id])
                    if after is None:
                        first_grouped.set()
                        # Holds the row lock while the second writer runs.
                        time.sleep(0.5)
            except Exception as exc:
                errors.append(exc)

        writers = [
            threading.Thread(
                target=write, args=("Raced (Europe)",), kwargs={"after": None}
            ),
            threading.Thread(
                target=write, args=("Raced (Japan)",), kwargs={"after": first_grouped}
            ),
        ]
        for writer in writers:
            writer.start()
        for writer in writers:
            writer.join()

        assert errors == []
        groups = _groups()
        assert len(groups) == 3
        assert set(groups.values()) == {existing.id}


class TestVersionRanks:
    def test_a_rom_with_no_sibling_ranks_first(self, platform: Platform):
        rom = make_rom(platform, "Alone", igdb_id=1)

        assert _ranks() == {rom.id: (None, 1)}

    def test_versions_rank_in_the_order_the_gallery_picks_them(
        self, platform: Platform, mocker
    ):
        _prefer_regions(mocker, "jp", "us")
        demo = make_rom(platform, "Game (Demo)", igdb_id=5, regions=["Japan"])
        usa = make_rom(platform, "Game (USA)", igdb_id=5, regions=["USA"])
        japan = make_rom(platform, "Game (Japan)", igdb_id=5, regions=["Japan"])

        assert _ranks() == {
            japan.id: (demo.id, 1),
            usa.id: (demo.id, 2),
            demo.id: (demo.id, 3),
        }
        assert _gallery(platform) == [japan.id]

    def test_a_new_region_priority_reranks_only_what_moved(
        self, platform: Platform, mocker
    ):
        _prefer_regions(mocker, "us", "jp")
        usa = make_rom(platform, "Game (USA)", igdb_id=5, regions=["USA"])
        japan = make_rom(platform, "Game (Japan)", igdb_id=5, regions=["Japan"])
        make_rom(platform, "Alone", igdb_id=6)

        assert db_rom_handler.rebuild_sibling_groups() == 0
        _prefer_regions(mocker, "jp", "us")
        assert db_rom_handler.rebuild_sibling_groups() == 2
        assert _ranks()[japan.id] == (usa.id, 1)
        assert _ranks()[usa.id] == (usa.id, 2)

    def test_a_write_from_anywhere_reranks_the_group(self, platform: Platform, mocker):
        _prefer_regions(mocker, "jp", "us")
        first = make_rom(platform, "Game A", igdb_id=5, regions=["USA"])
        second = make_rom(platform, "Game B", igdb_id=5, regions=["Europe"])
        japan = ["Japan"]

        with sync_session.begin() as session:
            session.execute(
                update(Rom).where(Rom.id == second.id).values(regions=japan)
            )
        assert _ranks()[second.id][1] == 1

        with sync_session.begin() as session:
            session.execute(
                update(Rom),
                [
                    {"id": first.id, "regions": japan},
                    {"id": second.id, "regions": ["USA"]},
                ],
            )
        assert _ranks()[first.id][1] == 1

        with sync_session.begin() as session:
            session.get_one(Rom, first.id).regions = ["Korea"]
        assert _ranks()[second.id][1] == 1

    def test_a_rolled_back_write_ranks_nothing(self, platform: Platform, mocker):
        rom = make_rom(platform, "Game", igdb_id=5)
        rank_again = mocker.patch.object(version_rank, "_rank_again")

        with sync_session() as session:
            session.execute(update(Rom).where(Rom.id == rom.id).values(regions=["USA"]))
            session.rollback()
            session.commit()

        rank_again.assert_not_called()

    @pytest.mark.leaves_wrong_ranks
    def test_a_failure_to_rank_keeps_the_save(self, platform: Platform, mocker):
        _prefer_regions(mocker, "us")
        make_rom(platform, "Game A", igdb_id=5)
        second = make_rom(platform, "Game B", igdb_id=5)
        mocker.patch.object(version_rank, "_rank_again", side_effect=RuntimeError)

        saved = db_rom_handler.update_rom(second.id, {"regions": ["USA"]})

        assert saved.regions == ["USA"]
        mocker.stopall()
        _prefer_regions(mocker, "us")
        assert db_rom_handler.rebuild_sibling_groups() == 2

    def test_a_region_edit_and_a_rename_rerank_the_group(
        self, platform: Platform, mocker
    ):
        _prefer_regions(mocker, "us")
        first = make_rom(platform, "Game A", igdb_id=5)
        second = make_rom(platform, "Game B", igdb_id=5)
        assert _ranks()[first.id][1] == 1

        db_rom_handler.update_rom(second.id, {"regions": ["USA"]})
        assert _ranks()[second.id][1] == 1
        assert _ranks()[first.id][1] == 2

        db_rom_handler.update_rom(second.id, {"fs_name": "Game B (Beta).zip"})
        assert _ranks()[second.id][1] == 2
        assert _ranks()[first.id][1] == 1

    def test_a_rescan_that_changes_the_region_reranks_the_group(
        self, platform: Platform, mocker
    ):
        _prefer_regions(mocker, "us")
        first = make_rom(platform, "Game A", igdb_id=5)
        second = make_rom(platform, "Game B", igdb_id=5)

        make_rom(platform, "Game B", id=second.id, igdb_id=5, regions=["USA"])

        assert _ranks()[second.id] == (first.id, 1)
        assert _ranks()[first.id] == (first.id, 2)

    def test_splitting_a_group_clears_its_ranks(self, platform: Platform):
        first, bridge, last = _chain(platform)
        assert sorted(rank for _, rank in _ranks().values()) == [1, 2, 3]

        db_rom_handler.delete_rom(bridge.id)

        assert _ranks() == {first.id: (None, 1), last.id: (None, 1)}

    def test_every_group_is_ranked_whole_across_chunks(
        self, platform: Platform, monkeypatch
    ):
        roms = [make_rom(platform, f"Game {n}", igdb_id=5) for n in range(5)]
        expected = {rom.id: (roms[0].id, n + 1) for n, rom in enumerate(roms)}
        assert _ranks() == expected

        with sync_session.begin() as session:
            session.query(RomFacets).update({"group_id": None, "version_rank": 1})
        monkeypatch.setattr(sibling_groups, "_CHUNK_SIZE", 2)
        db_rom_handler.update_rom(roms[3].id, {"fs_name": "Game 3.zip"})

        assert _ranks() == expected

    @pytest.mark.leaves_wrong_ranks
    def test_a_platform_rebuild_ranks_only_that_platform(
        self, platform: Platform, other_platform: Platform
    ):
        mine = [make_rom(platform, f"Game {n}", igdb_id=5) for n in range(2)]
        other = [make_rom(other_platform, f"Game {n}", igdb_id=5) for n in range(2)]
        with sync_session.begin() as session:
            session.query(RomFacets).update({"group_id": None, "version_rank": 1})

        db_rom_handler.rebuild_sibling_groups([platform.id])

        ranks = _ranks()
        assert [ranks[rom.id] for rom in mine] == [(mine[0].id, 1), (mine[0].id, 2)]
        assert [ranks[rom.id] for rom in other] == [(None, 1), (None, 1)]

    def test_saving_two_versions_at_once_ranks_them_right(
        self, platform: Platform, mocker
    ):
        _prefer_regions(mocker, "us", "jp")
        roms = [make_rom(platform, f"Game {n}", igdb_id=5) for n in range(2)]
        errors: list[Exception] = []
        wrong: list[int] = []

        for swap in (False, True) * 8:
            together = threading.Barrier(2)

            def save(
                rom_id: int, region: str, together: threading.Barrier = together
            ) -> None:
                together.wait(timeout=5)
                try:
                    db_rom_handler.update_rom(rom_id, {"regions": [region]})
                except Exception as exc:
                    errors.append(exc)

            regions = ("Japan", "USA") if swap else ("USA", "Japan")
            writers = [
                threading.Thread(target=save, args=(rom.id, region))
                for rom, region in zip(roms, regions, strict=True)
            ]
            for writer in writers:
                writer.start()
            for writer in writers:
                writer.join()
            wrong.append(db_rom_handler.rebuild_sibling_groups())

        assert errors == []
        assert wrong == [0] * 16


class TestSiblingRepresentatives:
    def test_every_version_maps_to_the_gallery_card(
        self, admin_user: User, platform: Platform
    ):
        first, bridge, last = _chain(platform)
        (card,) = _gallery(platform, admin_user.id)

        representatives = db_rom_handler.get_sibling_representatives(
            [first.id, bridge.id, last.id],
            user_id=admin_user.id,
            visibility=UNRESTRICTED,
        )

        assert representatives == {first.id: card, bridge.id: card, last.id: card}

    def test_the_users_main_version_wins(self, admin_user: User, platform: Platform):
        first, bridge, last = _chain(platform)
        rom_user = db_rom_handler.add_rom_user(rom_id=last.id, user_id=admin_user.id)
        db_rom_handler.update_rom_user(rom_user.id, {"is_main_sibling": True})

        representatives = db_rom_handler.get_sibling_representatives(
            [first.id], user_id=admin_user.id, visibility=UNRESTRICTED
        )

        assert representatives == {first.id: last.id}
        assert _gallery(platform, admin_user.id) == [last.id]

    def test_a_version_the_user_hid_does_not_represent(
        self, admin_user: User, platform: Platform
    ):
        first, bridge, last = _chain(platform)
        with sync_session.begin() as session:
            session.add(RomUser(rom_id=first.id, user_id=admin_user.id, hidden=True))

        representatives = db_rom_handler.get_sibling_representatives(
            [first.id], user_id=admin_user.id, visibility=UNRESTRICTED
        )

        assert representatives[first.id] != first.id

    def test_a_full_tie_goes_to_the_lowest_id(
        self, admin_user: User, platform: Platform
    ):
        """Same stem, same (absent) region: only the id can break the tie."""
        first = make_rom(platform, "Tie", fs_extension="zip", igdb_id=80)
        second = make_rom(platform, "Tie", fs_extension="7z", igdb_id=80)

        assert _gallery(platform, admin_user.id) == [first.id]
        assert db_rom_handler.get_sibling_representatives(
            [second.id], user_id=admin_user.id, visibility=UNRESTRICTED
        ) == {second.id: first.id}

    def test_a_rom_without_siblings_represents_itself(
        self, admin_user: User, platform: Platform
    ):
        rom = make_rom(platform, "Solo", igdb_id=70)

        assert db_rom_handler.get_sibling_representatives(
            [rom.id], user_id=admin_user.id, visibility=UNRESTRICTED
        ) == {rom.id: rom.id}

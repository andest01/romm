"""Checks for the `roms_facets` mirror that backs the filter dropdowns.

The table holds a copy of each ROM's filter values (migration 0100) and is
maintained by database triggers on `roms`, not by application code, so these
tests write through the normal handlers and assert the mirror follows.
"""

import gc

import pytest
from sqlalchemy import String, select, text, update
from sqlalchemy.engine import CursorResult, ExecutionContext
from sqlalchemy.orm import undefer
from tests.factories import make_rom

from handler.auth.rom_visibility import UNRESTRICTED
from handler.database import db_rom_handler, roms_handler
from handler.database.base_handler import sync_engine, sync_session
from models.platform import Platform
from models.rom import (
    METADATA_SOURCE_COLUMNS,
    METADATA_SOURCE_FACET_COLUMNS,
    Rom,
    RomFacets,
)
from utils.database import is_postgresql


def _facets(rom_id: int) -> RomFacets | None:
    with sync_session.begin() as session:
        return session.scalar(
            select(RomFacets)
            .options(undefer(RomFacets.titles))
            .where(RomFacets.rom_id == rom_id)
        )


def _mirrored(rom_id: int) -> tuple[RomFacets, Rom]:
    facets = _facets(rom_id)
    with sync_session.begin() as session:
        rom = session.scalar(
            select(Rom).options(undefer(Rom.search_titles)).where(Rom.id == rom_id)
        )
    assert facets is not None and rom is not None
    return facets, rom


def _search(word: str) -> list[int]:
    with sync_engine.connect() as connection:
        matches = (
            "titles LIKE :like"
            if is_postgresql(connection)
            else "MATCH (titles) AGAINST (:word IN BOOLEAN MODE)"
        )
        params = {"like": f"% {word}%"} if is_postgresql(connection) else {"word": word}
        return list(
            connection.scalars(
                text(f"SELECT rom_id FROM roms_facets WHERE {matches}"),  # nosec B608
                params,
            )
        )


def _assert_gallery_values_match(rom_id: int) -> None:
    facets, rom = _mirrored(rom_id)
    assert facets.name_sort_key == rom.name_sort_key
    assert facets.titles == rom.search_titles
    assert facets.fs_size_bytes == rom.fs_size_bytes
    assert facets.rating == rom.generated_average_rating
    assert facets.release_date == rom.generated_first_release_date
    assert facets.hltb_main_story == rom.generated_hltb_main_story
    assert facets.added_at == rom.created_at
    assert facets.missing == rom.missing_from_fs
    assert facets.physical == rom.is_physical
    assert facets.version_name == rom.fs_name_no_ext
    assert facets.primary_region == rom.generated_primary_region


class TestRomFacets:
    def test_insert_mirrors_the_rom(self, rom: Rom):
        facets = _facets(rom.id)
        assert facets is not None
        assert facets.platform_id == rom.platform_id

    def test_min_age_mirrors_the_rom(self, rom: Rom):
        db_rom_handler.update_rom(
            rom.id,
            {"igdb_metadata": {"age_ratings": [{"category": "CERO", "rating": "C"}]}},
        )

        facets = _facets(rom.id)
        assert facets is not None
        assert facets.min_age == 15

    def test_release_types_mirror_the_rom(self, rom: Rom):
        db_rom_handler.update_rom(rom.id, {"tags": ["Translation"]})

        facets = _facets(rom.id)
        assert facets is not None
        assert facets.release_types == ["translation"]

    def test_update_mirrors_derived_and_raw_values(self, rom: Rom):
        db_rom_handler.update_rom(
            rom.id,
            {
                "igdb_metadata": {"genres": ["Action", "RPG"], "franchises": ["Zelda"]},
                "regions": ["USA"],
                "tags": ["Proto"],
            },
        )

        facets = _facets(rom.id)
        assert facets is not None
        assert facets.genres == ["Action", "RPG"]
        assert facets.franchises == ["Zelda"]
        assert facets.regions == ["USA"]
        assert facets.tags == ["Proto"]

    def test_provider_ids_mirror_the_rom(self, rom: Rom):
        # Backs the Server Stats metadata-coverage breakdown, which counts these
        # off the mirror instead of scanning `roms`.
        db_rom_handler.update_rom(
            rom.id,
            {"igdb_id": 1234, "moby_id": 56, "flashpoint_id": "fp-1"},
        )

        facets = _facets(rom.id)
        assert facets is not None
        assert facets.igdb_id == 1234
        assert facets.moby_id == 56
        assert facets.flashpoint_id == "fp-1"
        # Sources the ROM didn't match stay null.
        assert facets.ss_id is None

    def test_every_provider_id_is_mirrored(self, rom: Rom):
        """Guards the trigger column list: a provider missed there mirrors null."""
        # A string id for the providers whose column is a slug, or else an int.
        values = {
            slug: f"{slug}-1" if isinstance(column.type, String) else index + 1
            for index, (slug, column) in enumerate(METADATA_SOURCE_COLUMNS.items())
        }
        db_rom_handler.update_rom(
            rom.id,
            {
                column.key: values[slug]
                for slug, column in METADATA_SOURCE_COLUMNS.items()
            },
        )

        facets = _facets(rom.id)
        assert facets is not None
        assert {
            slug: getattr(facets, column.key)
            for slug, column in METADATA_SOURCE_FACET_COLUMNS.items()
        } == values

    def test_publishers_developers_mirror(self, rom: Rom):
        db_rom_handler.update_rom(
            rom.id,
            {
                "ss_metadata": {
                    "companies": ["Atari", "Artech Studios"],
                    "publishers": ["Atari"],
                    "developers": ["Artech Studios"],
                }
            },
        )

        facets = _facets(rom.id)
        assert facets is not None
        assert facets.publishers == ["Atari"]
        assert facets.developers == ["Artech Studios"]

        filters = db_rom_handler.get_rom_filters(UNRESTRICTED)
        assert "Atari" in filters["publishers"]
        assert "Artech Studios" in filters["developers"]

    def test_gallery_values_mirror_an_insert_and_an_update(
        self, rom: Rom, platform: Platform
    ):
        _assert_gallery_values_match(rom.id)

        db_rom_handler.update_rom(
            rom.id,
            {
                "name": "Zephyr Quest",
                "fs_size_bytes": 5_000_000_000,
                "missing_from_fs": True,
                "is_physical": True,
                "fs_name": "Zephyr Quest (Japan) (Beta).zip",
                "regions": ["Japan"],
                "igdb_metadata": {
                    "total_rating": "81.37",
                    "first_release_date": 700_000_000,
                },
                "hltb_metadata": {"main_story": 36_000},
            },
        )

        _assert_gallery_values_match(rom.id)
        facets, _ = _mirrored(rom.id)
        assert facets.name_sort_key == "zephyr quest"
        assert facets.fs_size_bytes == 5_000_000_000
        assert facets.rating is not None
        assert facets.release_date is not None
        assert facets.hltb_main_story is not None
        assert facets.missing and facets.physical
        assert facets.version_name == "Zephyr Quest (Japan) (Beta)"
        assert facets.primary_region == "Japan"
        assert facets.prerelease

    def test_titles_stay_searchable_after_a_rename(self, rom: Rom):
        db_rom_handler.update_rom(rom.id, {"name": "Zephyr Quest"})
        assert _search("zephyr") == [rom.id]

        db_rom_handler.update_rom(rom.id, {"name": "Marigold Quest"})
        assert _search("zephyr") == []
        assert _search("marigold") == [rom.id]

    def test_one_statement_updates_many_roms(self, platform: Platform):
        roms = [make_rom(platform, f"Game {n}") for n in range(3)]

        with sync_session.begin() as session:
            session.execute(
                update(Rom),
                [
                    {
                        "id": rom.id,
                        "search_titles": f" zephyr quest {rom.id}",
                        "fs_size_bytes": 500 + rom.id,
                    }
                    for rom in roms
                ],
            )

        assert sorted(_search("zephyr")) == [rom.id for rom in roms]
        for rom in roms:
            facets = _facets(rom.id)
            assert facets is not None and facets.fs_size_bytes == 500 + rom.id

    @pytest.mark.parametrize("source", sorted(METADATA_SOURCE_COLUMNS))
    def test_matched_follows_every_provider_id(self, rom: Rom, source: str):
        column = METADATA_SOURCE_COLUMNS[source]
        is_text = isinstance(column.type, String)
        empty = {c.key: None for c in METADATA_SOURCE_COLUMNS.values()}

        for value, matched in (
            (None, False),
            ("x1" if is_text else 7, True),
            ("" if is_text else 0, False),
        ):
            db_rom_handler.update_rom(rom.id, {**empty, column.key: value})
            facets, _ = _mirrored(rom.id)
            assert facets.matched is matched
            assert facets.matched == bool(db_rom_handler.get_roms_scalar(matched=True))

    @pytest.mark.parametrize(
        "column,key",
        [
            ("hasheous_metadata", "tosec_match"),
            ("hasheous_metadata", "mame_arcade_match"),
            ("hasheous_metadata", "mame_mess_match"),
            ("hasheous_metadata", "nointro_match"),
            ("hasheous_metadata", "redump_match"),
            ("hasheous_metadata", "mame_redump_match"),
            ("hasheous_metadata", "whdload_match"),
            ("hasheous_metadata", "ra_match"),
            ("hasheous_metadata", "fbneo_match"),
            ("hasheous_metadata", "puredos_match"),
            ("ra_metadata", "hash_match"),
        ],
    )
    def test_verified_follows_the_verified_filter(
        self, rom: Rom, column: str, key: str
    ):
        for metadata, verified in (
            ({}, False),
            ({key: None}, False),
            ({key: False}, False),
            ({key: True}, True),
            (None, False),
        ):
            db_rom_handler.update_rom(rom.id, {column: metadata})
            facets, _ = _mirrored(rom.id)
            assert facets.verified is verified
            assert facets.verified == bool(
                db_rom_handler.get_roms_scalar(verified=True)
            )

    def test_an_update_that_changes_nothing_mirrored_writes_nothing(self, rom: Rom):
        with sync_session.begin() as session:
            session.execute(
                text("UPDATE roms_facets SET updated_at = '2001-01-01 00:00:00'")
            )

        db_rom_handler.update_rom(rom.id, {"summary": "A new summary"})
        facets, _ = _mirrored(rom.id)
        assert facets.updated_at.year == 2001

        db_rom_handler.update_rom(rom.id, {"fs_size_bytes": 77})
        facets, _ = _mirrored(rom.id)
        assert facets.updated_at.year > 2001

    def test_steam_only_metadata_mirrors(self, rom: Rom):
        # Steam feeds the same generated columns as every other provider, so a
        # game matched only there is filterable and indexable like any other.
        db_rom_handler.update_rom(
            rom.id,
            {
                "steam_metadata": {
                    "genres": ["Action", "Indie"],
                    "companies": ["Team Cherry"],
                    "developers": ["Team Cherry"],
                    "publishers": ["Team Cherry"],
                    "game_modes": ["Single player"],
                }
            },
        )

        facets = _facets(rom.id)
        assert facets is not None
        assert facets.genres == ["Action", "Indie"]
        assert facets.companies == ["Team Cherry"]
        assert facets.developers == ["Team Cherry"]
        assert facets.publishers == ["Team Cherry"]
        assert facets.game_modes == ["Single player"]

    def test_unrated_player_count_matches_no_player_count_filter(
        self, rom: Rom, platform: Platform
    ):
        solo = make_rom(
            platform,
            "solo",
            igdb_metadata={"player_count": "1"},
        )

        facets = _facets(rom.id)
        assert facets is not None
        assert facets.player_count is None
        assert [r.id for r in db_rom_handler.get_roms_scalar(player_counts=["1"])] == [
            solo.id
        ]
        assert db_rom_handler.get_rom_filters(UNRESTRICTED)["player_counts"] == ["1"]

    def test_delete_cascades(self, rom: Rom):
        rom_id = rom.id
        db_rom_handler.delete_rom(rom_id)

        assert _facets(rom_id) is None

    def test_filter_values_follow_a_metadata_edit(self, rom: Rom):
        db_rom_handler.update_rom(
            rom.id, {"igdb_metadata": {"genres": ["Puzzle"]}, "languages": ["En"]}
        )

        filters = db_rom_handler.get_rom_filters(UNRESTRICTED)
        assert "Puzzle" in filters["genres"]
        assert "En" in filters["languages"]

    def test_filter_values_merge_repeated_lists(
        self, rom: Rom, second_rom: Rom, platform: Platform, monkeypatch
    ):
        # Three copies of one list can't share a batch of two, so a repeat is
        # always skipped in a later batch, whatever order the rows come back in.
        monkeypatch.setattr(roms_handler, "_FILTER_VALUES_BATCH_SIZE", 2)
        third = make_rom(platform, "test_rom_3", slug="test_rom_slug_3")
        for rom_id in (rom.id, second_rom.id, third.id):
            db_rom_handler.update_rom(
                rom_id, {"igdb_metadata": {"genres": ["RPG", "Action"]}}
            )
        fourth = make_rom(platform, "test_rom_4", slug="test_rom_slug_4")
        db_rom_handler.update_rom(
            fourth.id, {"igdb_metadata": {"genres": ["Puzzle", "RPG"]}}
        )
        make_rom(platform, "test_rom_5", slug="test_rom_slug_5")

        filters = db_rom_handler.get_rom_filters(UNRESTRICTED)
        assert filters["genres"] == ["Action", "Puzzle", "RPG"]
        assert filters["platforms"] == [platform.id]

    def test_filter_values_survive_a_scalar_where_a_list_belongs(
        self, rom: Rom, second_rom: Rom
    ):
        db_rom_handler.update_rom(rom.id, {"manual_metadata": {"genres": "RPG"}})
        db_rom_handler.update_rom(
            second_rom.id, {"igdb_metadata": {"genres": ["Action"]}}
        )

        assert "Action" in db_rom_handler.get_rom_filters(UNRESTRICTED)["genres"]

    def test_filter_values_free_the_cursor_without_the_gc(self, rom: Rom):
        # A cursor left for the cyclic GC is finalized on whichever thread
        # collects next, which segfaults the mariadb connector under load.
        db_rom_handler.update_rom(rom.id, {"igdb_metadata": {"genres": ["Puzzle"]}})
        was_enabled, debug_flags = gc.isenabled(), gc.get_debug()
        gc.collect()
        gc.disable()
        gc.set_debug(gc.DEBUG_SAVEALL)
        garbage_start = len(gc.garbage)
        try:
            db_rom_handler.get_rom_filters(UNRESTRICTED)
            gc.collect()
            # The execution context owns the DBAPI cursor, so check it as well.
            leaked = [
                o
                for o in gc.garbage[garbage_start:]
                if isinstance(o, (CursorResult, ExecutionContext))
            ]
        finally:
            gc.set_debug(debug_flags)
            del gc.garbage[garbage_start:]
            if was_enabled:
                gc.enable()

        assert leaked == []

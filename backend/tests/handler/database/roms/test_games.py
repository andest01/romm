import random
import threading
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import delete, insert, select, text
from sqlalchemy.exc import IntegrityError
from tests.factories import make_platform, make_rom

from handler.database import db_platform_handler, db_rom_handler
from handler.database.base_handler import sync_session
from models.platform import Platform
from models.rom import Game, GameRom, Rom, RomFacets, RomIdentityKey
from utils.sibling_groups import sibling_groups


def _games() -> dict[int, int]:
    """Each ROM's game, after checking that no game is empty."""
    with sync_session.begin() as session:
        game_of = {
            rom_id: game_id
            for rom_id, game_id in session.execute(
                select(RomFacets.rom_id, RomFacets.game_id)
            ).all()
        }
        assert set(session.scalars(select(Game.id)).all()) == set(game_of.values())
        assert set(session.scalars(select(Rom.id)).all()) == set(game_of)
        assert game_of == {
            rom_id: game_id
            for rom_id, game_id in session.execute(
                select(GameRom.rom_id, GameRom.game_id)
            ).all()
        }
    return game_of


def _names() -> list[str]:
    with sync_session.begin() as session:
        return list(
            session.scalars(select(Game.name_sort_key).order_by(Game.name_sort_key))
        )


def _sort_key(rom: Rom) -> str:
    assert rom.name_sort_key is not None
    return rom.name_sort_key


class TestEveryRomHasAGame:
    def test_an_unmatched_rom_gets_its_own(self, platform: Platform):
        first = make_rom(platform, "One")
        second = make_rom(platform, "Two")

        games = _games()

        assert games[first.id] != games[second.id]
        assert _names() == sorted([_sort_key(first), _sort_key(second)])

    def test_a_raw_insert_gets_one_too(self, platform: Platform):
        rom = make_rom(platform, "One")
        with sync_session.begin() as session:
            row = dict(
                session.execute(
                    select(
                        Rom.platform_id,
                        Rom.fs_name_no_tags,
                        Rom.fs_name_no_ext,
                        Rom.fs_extension,
                        Rom.fs_path,
                        Rom.name_sort_key,
                    ).where(Rom.id == rom.id)
                )
                .one()
                ._mapping
            )
            session.execute(
                insert(Rom).values(**row, fs_name="raw.zip", full_path_hash="f" * 64)
            )

        assert len(set(_games().values())) == 2

    def test_a_rom_cannot_be_left_without_one(self, platform: Platform):
        make_rom(platform, "One")

        with pytest.raises(IntegrityError), sync_session.begin() as session:
            session.execute(text("DELETE FROM games"))


class TestVersionsShareAGame:
    def test_a_match_joins_two_games_and_an_unmatch_splits_them(
        self, platform: Platform
    ):
        first = make_rom(platform, "Zelda (USA)", igdb_id=10)
        second = make_rom(platform, "Zelda (Japan)")
        before = _games()

        db_rom_handler.update_rom(second.id, {"igdb_id": 10})
        joined = _games()
        db_rom_handler.update_rom(second.id, {"igdb_id": None})
        split = _games()

        assert joined == {first.id: before[first.id], second.id: before[first.id]}
        assert split[first.id] == before[first.id]
        assert split[second.id] != split[first.id]

    def test_the_same_id_on_two_platforms_is_two_games(self, platform: Platform):
        other = make_platform("other")
        first = make_rom(platform, "Zelda", igdb_id=10)
        second = make_rom(other, "Zelda", igdb_id=10)

        games = _games()

        assert games[first.id] != games[second.id]

    def test_a_rom_that_changes_platform_leaves_its_game(self, platform: Platform):
        other = make_platform("other")
        first = make_rom(platform, "Zelda (USA)", igdb_id=10)
        second = make_rom(platform, "Zelda (Japan)", igdb_id=10)

        db_rom_handler.update_rom(second.id, {"platform_id": other.id})

        games = _games()
        assert games[first.id] != games[second.id]
        with sync_session.begin() as session:
            platforms = {
                game_id: platform_id
                for game_id, platform_id in session.execute(
                    select(Game.id, Game.platform_id)
                ).all()
            }
        assert platforms == {games[first.id]: platform.id, games[second.id]: other.id}

    def test_deleting_the_bridge_splits_and_deleting_the_last_removes(
        self, platform: Platform
    ):
        first = make_rom(platform, "A", igdb_id=10)
        bridge = make_rom(platform, "B", igdb_id=10, ss_id=20)
        last = make_rom(platform, "C", ss_id=20)
        assert len(set(_games().values())) == 1

        db_rom_handler.delete_rom(bridge.id)
        assert len(set(_games().values())) == 2

        db_rom_handler.delete_rom(first.id)
        db_rom_handler.delete_rom(last.id)
        assert _games() == {}

    def test_deleting_the_platform_removes_its_games(self, platform: Platform):
        make_rom(platform, "A", igdb_id=10)
        make_rom(platform, "B", igdb_id=10)

        db_platform_handler.delete_platform(platform.id)

        assert _games() == {}


class TestTheName:
    def test_it_comes_from_the_first_provider_whatever_the_order(
        self, platform: Platform
    ):
        make_rom(platform, "Aaa", ss_id=20)
        igdb = make_rom(platform, "Mmm", igdb_id=10, ss_id=20)
        make_rom(platform, "Bbb", ss_id=20)

        assert _names() == [_sort_key(igdb)]

    def test_it_follows_a_rename_and_a_departure(self, platform: Platform):
        first = make_rom(platform, "Aaa", igdb_id=10)
        second = make_rom(platform, "Bbb", igdb_id=10)
        assert _names() == [_sort_key(first)]

        renamed = db_rom_handler.update_rom(first.id, {"name": "Ccc"})
        assert _names() == [_sort_key(second)]

        db_rom_handler.delete_rom(second.id)
        assert _names() == [_sort_key(renamed)]

    def test_saving_two_versions_at_once_keeps_the_row_count(self, platform: Platform):
        roms = [make_rom(platform, name, igdb_id=10) for name in ("Aaa", "Bbb")]

        with sync_session.begin() as session:
            for rom in session.scalars(
                select(Rom).where(Rom.id.in_(r.id for r in roms))
            ):
                rom.name_sort_key = f"x {rom.name_sort_key}"

        assert _names() == [f"x {_sort_key(roms[0])}"]


class TestTwoWritersAtOnce:
    def test_two_lone_versions_matched_together_share_a_game(self, platform: Platform):
        for turn in range(15):
            pair = [make_rom(platform, f"{turn} {name}") for name in "ab"]
            gate = threading.Barrier(2)

            def match(
                rom: Rom, gate: threading.Barrier = gate, key: int = turn
            ) -> None:
                gate.wait()
                db_rom_handler.update_rom(rom.id, {"igdb_id": 1000 + key})

            with ThreadPoolExecutor(2) as pool:
                list(pool.map(match, pair))

            games = _games()
            assert games[pair[0].id] == games[pair[1].id]

    def test_a_storm_of_saves_leaves_the_right_games(self, platform: Platform):
        roms = [make_rom(platform, f"Rom {number}") for number in range(40)]

        def work(seed: int) -> None:
            rng = random.Random(seed)
            actions: list[Callable[[int], object]] = [
                lambda id: db_rom_handler.update_rom(
                    id, {"igdb_id": rng.choice([None, *range(1, 12)])}
                ),
                lambda id: db_rom_handler.update_rom(
                    id, {"ss_id": rng.choice([None, *range(1, 12)])}
                ),
                lambda id: db_rom_handler.update_rom(
                    id, {"name": f"Name {rng.randint(1, 99)}"}
                ),
                lambda _: make_rom(platform, f"New {seed} {rng.random()}", igdb_id=3),
            ]
            for _ in range(25):
                rng.choice(actions)(rng.choice(roms).id)

        with ThreadPoolExecutor(6) as pool:
            list(pool.map(work, range(6)))

        games = _games()
        with sync_session.begin() as session:
            keys = [
                (rom_id, (provider, provider_id))
                for rom_id, provider, provider_id in session.execute(
                    select(
                        RomIdentityKey.rom_id,
                        RomIdentityKey.provider,
                        RomIdentityKey.provider_id,
                    )
                ).all()
            ]
            naming = {
                rom_id: (0 if igdb_id else 2 if ss_id else 99, name or "")
                for rom_id, igdb_id, ss_id, name in session.execute(
                    select(Rom.id, Rom.igdb_id, Rom.ss_id, Rom.name_sort_key)
                ).all()
            }
        groups = sibling_groups(keys)
        expected: dict[int, set[int]] = {}
        stored: dict[int, set[int]] = {}
        for rom_id, game_id in games.items():
            expected.setdefault(groups.get(rom_id, rom_id), set()).add(rom_id)
            stored.setdefault(game_id, set()).add(rom_id)
        assert sorted(map(sorted, stored.values())) == sorted(
            map(sorted, expected.values())
        )
        names = sorted(min(map(naming.__getitem__, ids))[1] for ids in stored.values())
        assert sorted(_names()) == names


def test_a_cascade_from_roms_removes_games(platform: Platform):
    make_rom(platform, "One")

    with sync_session.begin() as session:
        session.execute(delete(Rom).where(Rom.platform_id == platform.id))

    assert _games() == {}


def test_refilling_the_facets_keeps_every_game(platform: Platform):
    make_rom(platform, "A", igdb_id=10)
    make_rom(platform, "B", igdb_id=10)
    make_rom(platform, "C")
    before = _games()

    with sync_session.begin() as session:
        columns = ", ".join(
            column.name
            for column in RomFacets.__table__.columns
            if column.name != "game_id"
        )
        session.execute(
            text(f"CREATE TEMPORARY TABLE kept AS SELECT {columns} FROM roms_facets")
        )
        session.execute(text("DELETE FROM roms_facets"))
        session.execute(
            text(f"INSERT INTO roms_facets ({columns}) SELECT {columns} FROM kept")
        )
        session.execute(text("DROP TABLE kept"))

    assert _games() == before

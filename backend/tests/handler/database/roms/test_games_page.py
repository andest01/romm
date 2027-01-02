import random

import pytest
from sqlalchemy import select
from tests.factories import make_platform, make_rom

from handler.auth.rom_visibility import RomVisibilityFilter
from handler.database import db_rom_handler
from handler.database.base_handler import sync_session
from handler.database.roms.games_page import GamesQuery
from models.platform import Platform
from models.rom import Game, Rom, RomFacets
from models.user import User


@pytest.fixture
def library(platform: Platform, admin_user: User) -> list[Rom]:
    """Matched, unmatched, picked, hidden and rated ROMs over two platforms."""
    other = make_platform("other")
    rng = random.Random(3)
    regions = ("USA", "Europe", "Japan", "Korea")
    roms = []
    for number in range(60):
        name = rng.choice(("Alpha", "Étoile", "Beta", "9 Lives", "Zeta"))
        rom = make_rom(
            rng.choice((platform, other)),
            f"{name} {number} ({rng.choice(regions)}){rng.choice(('', ' (Demo)'))}",
            igdb_id=rng.choice((None, *range(1, 15))),
            regions=[rng.choice(regions)],
        )
        roms.append(rom)
        if number % 4 == 0:
            entry = db_rom_handler.add_rom_user(rom_id=rom.id, user_id=admin_user.id)
            db_rom_handler.update_rom_user(
                entry.id,
                {"hidden": True} if number % 8 == 0 else {"is_main_sibling": True},
            )
    return roms


@pytest.mark.parametrize("descending", [False, True])
@pytest.mark.parametrize("rule", ["none", "platform", "roms", "age"])
@pytest.mark.parametrize("scoped", [False, True])
def test_it_shows_the_roms_the_gallery_showed_before(
    library: list[Rom],
    platform: Platform,
    admin_user: User,
    rule: str,
    scoped: bool,
    descending: bool,
):
    visibility = {
        "none": RomVisibilityFilter(),
        "platform": RomVisibilityFilter(hidden_platform_ids=frozenset({platform.id})),
        "roms": RomVisibilityFilter(
            hidden_rom_ids=frozenset(rom.id for rom in library[::3])
        ),
        "age": RomVisibilityFilter(age_limit=12),
    }[rule]
    platform_ids = [platform.id] if scoped else None
    query = GamesQuery(
        user_id=admin_user.id,
        visibility=visibility,
        platform_ids=platform_ids or (),
        descending=descending,
    )

    page, every_id = db_rom_handler.get_games_page(
        query, limit=10, offset=5, with_ids=True, with_index=True
    )
    before = db_rom_handler.get_rom_ids(
        user_id=admin_user.id,
        order_by="name",
        order_dir="asc",
        group_by_meta_id=True,
        platform_ids=platform_ids,
        visibility=visibility,
    )

    assert sorted(every_id) == sorted(before)
    assert page.rom_ids == every_id[5:15]
    assert page.total == len(every_id)
    assert _letters(every_id) == page.letters


def _letters(rom_ids: list[int]) -> list[tuple[str, int]]:
    with sync_session.begin() as session:
        name_of = {
            rom_id: name
            for rom_id, name in session.execute(
                select(RomFacets.rom_id, Game.name_sort_key).join(
                    Game, Game.id == RomFacets.game_id
                )
            ).all()
        }
    starts: dict[str, int] = {}
    for position, rom_id in enumerate(rom_ids):
        starts.setdefault(name_of[rom_id][0], position)
    return sorted(starts.items(), key=lambda start: start[1])


def test_letters_that_interleave_are_one_group(platform: Platform, admin_user: User):
    names = ("ea", "éa", "eb", "éc", "ed", "f", "日本", "ゼルダ", "-", "'a")
    names_of: dict[int, str] = {}
    for name in names:
        rom = make_rom(platform, name)
        names_of[rom.id] = name
        db_rom_handler.update_rom(
            rom.id, {"name_sort_key": name, "name_sort_key_custom": True}
        )

    for descending in (False, True):
        page, every_id = db_rom_handler.get_games_page(
            GamesQuery(
                user_id=admin_user.id,
                visibility=RomVisibilityFilter(),
                descending=descending,
            ),
            limit=72,
            offset=0,
            with_ids=True,
            with_index=True,
        )
        first_letters = [names_of[rom_id][0] for rom_id in every_id]
        positions = [start for _, start in page.letters]
        groups = [
            set(first_letters[start:end])
            for start, end in zip(positions, [*positions[1:], len(names)], strict=True)
        ]

        assert page.total == len(names)
        assert positions[0] == 0
        assert [label for label, _ in page.letters] == [min(group) for group in groups]
        # No letter has names in two groups.
        assert sum(map(len, groups)) == len(set(first_letters))

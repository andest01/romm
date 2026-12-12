"""Golden titles: what a search finds, whatever the database underneath.

Titles are invented. Each one stands for a kind of real title that search has missed.
"""

import pytest
from tests.factories import make_rom

from handler.database import db_rom_handler
from models.platform import Platform
from utils.title_folding import fold_search_title

KOREAN = "별의 노래"


@pytest.mark.parametrize(
    ("title", "folded"),
    [
        ("Rokéto", "roketo"),
        ("ROKETO", "roketo"),
        ("SuPeR TuRbO", "super turbo"),
        # Ł and ø are letters of their own, so a table spells them as an English keyboard types them.
        ("Łódź", "lodz"),
        ("Ærø", "aero"),
        # Case folding spells ß as ss.
        ("Straße", "strasse"),
        # Full-width letters and the ideographic space fold to their plain forms.
        ("ＮＯＶＡ　ＤＡＷＮ", "nova dawn"),
        # A Roman numeral character spells out as letters.
        ("Star Saga Ⅶ", "star saga vii"),
        # Typographic quotes fold to the ones a keyboard types.
        ("Kira’s Lantern", "kira's lantern"),
        # ™ and ® go: they are no part of a title's words.
        ("Zip™-Zap®", "zip-zap"),
        # The voicing mark is part of the kana, so ド stays ド, not ト.
        ("ドラゴンラリー", "ドラゴンラリー"),
        # Half-width kana and hiragana fold to the full-width katakana.
        ("ﾄﾞﾗｺﾞﾝ", "ドラゴン"),
        ("どらごん", "ドラゴン"),
    ],
)
def test_folding_drops_accents_case_and_compatibility_forms(title: str, folded: str):
    assert fold_search_title(title) == folded


def test_folding_splits_korean_syllables_into_their_letters():
    folded = fold_search_title(KOREAN)

    # Each syllable decomposes into its jamo, so the stored text grows.
    assert len(folded) > len(KOREAN)
    assert fold_search_title("노래") in folded


def _search_names(term: str) -> set[str | None]:
    return {rom.name for rom in db_rom_handler.get_roms_scalar(search_term=term)}


@pytest.fixture
def golden(platform: Platform) -> None:
    names = (
        "Rokéto Racer",
        "Łódź Rally",
        "Straße Fighter",
        "ＮＯＶＡ ＤＡＷＮ",
        "Star Saga Ⅶ",
        "ドラゴンラリー",
        KOREAN,
        "БУРАН",
        "Kira’s Lantern",
        "Zip™-Zap",
        "Super Turbo Bros",
    )
    # Filenames no term matches, so only the names decide.
    for index, name in enumerate(names):
        make_rom(platform, name, fs_stem=f"golden_{index}")


@pytest.mark.parametrize(
    ("term", "expected"),
    [
        ("roketo", {"Rokéto Racer"}),
        ("ROKÉTO", {"Rokéto Racer"}),
        ("roke", {"Rokéto Racer"}),
        ("łódź", {"Łódź Rally"}),
        ("ŁODZ", {"Łódź Rally"}),
        ("lodz", {"Łódź Rally"}),
        ("straße", {"Straße Fighter"}),
        ("strasse", {"Straße Fighter"}),
        ("nova dawn", {"ＮＯＶＡ ＤＡＷＮ"}),
        ("ＮＯＶＡ", {"ＮＯＶＡ ＤＡＷＮ"}),
        ("star saga vii", {"Star Saga Ⅶ"}),
        ("ドラゴン", {"ドラゴンラリー"}),
        ("どらごん", {"ドラゴンラリー"}),
        ("ﾄﾞﾗｺﾞﾝ", {"ドラゴンラリー"}),
        ("노래", {KOREAN}),
        ("буран", {"БУРАН"}),
        ("kira's", {"Kira’s Lantern"}),
        ("kira’s", {"Kira’s Lantern"}),
        ("zip-zap", {"Zip™-Zap"}),
        ("SuPeR TuRbO", {"Super Turbo Bros"}),
        ("TURBO bros", {"Super Turbo Bros"}),
    ],
)
@pytest.mark.usefixtures("golden")
def test_golden_titles_are_found_whatever_the_accents_case_and_script(
    term: str, expected: set[str]
):
    assert _search_names(term) == expected


@pytest.mark.parametrize(
    ("term", "expected"),
    [
        # Inside "Rokéto", across the accent.
        ("ke", {"Rokéto Racer"}),
        ("ss", {"Straße Fighter"}),
    ],
)
@pytest.mark.usefixtures("golden")
def test_a_short_term_matches_inside_a_word(term: str, expected: set[str]):
    assert _search_names(term) == expected


# A decision, pinned so changing it is deliberate: バ, パ and ハ are different words.
@pytest.mark.usefixtures("golden")
def test_a_kana_without_its_voicing_mark_is_a_different_word():
    assert _search_names("トラコン") == set()


@pytest.mark.usefixtures("golden")
def test_the_exact_title_ranks_first_whatever_the_accents(platform: Platform):
    make_rom(platform, "Rokéto Racer Turbo Mix", fs_stem="golden_mix")

    roms = db_rom_handler.get_roms_scalar(search_term="ROKETO RACER")

    assert roms[0].name == "Rokéto Racer"

import pytest

from utils.title_folding import alias_key, fold_search_title


@pytest.mark.parametrize(
    ("title", "folded"),
    [
        ("バス", "バス"),
        ("パズル", "パズル"),
        ("ﾊﾞｽ", "バス"),
        ("ぽけっと", "ポケット"),
        ("Straße Rokéto", "strasse roketo"),
    ],
)
def test_fold_search_title_keeps_what_makes_a_letter(title: str, folded: str):
    assert fold_search_title(title) == folded


def test_fold_search_title_tells_voiced_kana_apart():
    assert len({fold_search_title(kana) for kana in ("ハス", "バス", "パス")}) == 3


def test_alias_key_ignores_case_and_spacing_only():
    assert alias_key("  Star   SAGA ") == alias_key("star saga")
    assert alias_key("Rokéto") != alias_key("Roketo")
    assert alias_key("すたー") != alias_key("スター")

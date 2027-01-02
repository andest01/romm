from typing import Any

from fastapi.testclient import TestClient
from tests.factories import make_rom

from models.platform import Platform


def test_the_gallery_answers_the_same_without_the_id_list(
    platform: Platform, client: TestClient, access_token: str
):
    for number in range(12):
        make_rom(platform, f"Game {number}", igdb_id=number % 7 + 1)

    def ask(**extra: str) -> dict[str, Any]:
        response = client.get(
            "/api/roms",
            headers={"Authorization": f"Bearer {access_token}"},
            params={
                "group_by_meta_id": "true",
                "order_by": "name",
                "limit": 5,
                **extra,
            },
        )
        assert response.status_code == 200
        body: dict[str, Any] = response.json()
        return body

    full, light = ask(), ask(with_rom_id_index="false")

    assert full["total"] == 7
    assert len(full["rom_id_index"]) == 7
    assert light["rom_id_index"] == []
    assert [rom["id"] for rom in light["items"]] == full["rom_id_index"][:5]
    for key in ("total", "char_index", "limit", "offset"):
        assert light[key] == full[key]

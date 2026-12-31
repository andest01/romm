from sqlalchemy import Connection
from tools.seeding.database import bulk_insert, table

from models.permission import PermAction, PermEntity


def hidden_roms_and_overrides(
    conn: Connection, users: list[int], rom_ids: list[int]
) -> None:
    hidden, overrides = [], []
    for index, user_id in enumerate(users):
        if not index:
            continue
        hidden.append(
            {
                "entity": PermEntity.ROMS,
                "entity_id": rom_ids[index % len(rom_ids)],
                "user_id": user_id,
                "group_id": None,
            }
        )
        overrides.append(
            {
                "user_id": user_id,
                "entity": PermEntity.ROMS,
                "action": PermAction.DELETE,
                "granted": index % 2 == 0,
                "own_only": False,
            }
        )
    bulk_insert(conn, table("hidden_entities"), hidden)
    bulk_insert(conn, table("user_permission_overrides"), overrides)

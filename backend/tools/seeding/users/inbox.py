from sqlalchemy import Connection
from tools.seeding.database import bulk_insert, table

from utils.secret_box import seal


def notifications_and_channels(conn: Connection, users: list[int]) -> None:
    bulk_insert(
        conn,
        table("notifications"),
        [
            {
                "user_id": user_id,
                "kind": "custom",
                "level": "info",
                "title": "SEED notification",
                "body": "Seeded notification",
                "data": {},
            }
            for user_id in users
        ],
    )
    bulk_insert(
        conn,
        table("notification_channels"),
        [
            {
                "user_id": user_id,
                "type": "webhook",
                "name": "SEED webhook",
                "config": seal({"url": "https://example.invalid/hook"}),
                "min_level": "info",
                "enabled": False,
                "consecutive_failures": 0,
            }
            for user_id in users
        ],
    )

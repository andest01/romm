from collections.abc import Mapping, MutableMapping
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    import sqlalchemy as sa

PREFIX = "MIGRATE_FROM_DB_"
PROMISE = "This tool never writes your passwords or logins to a file."
DRIVERS = {
    "mariadb": "mariadb+mariadbconnector",
    "mysql": "mysql+pymysql",
    "postgresql": "postgresql+psycopg",
}
PORTS = {"mariadb": "3306", "mysql": "3306", "postgresql": "5432"}
ENGINE_NAMES = {"postgresql": "PostgreSQL", "mariadb": "MariaDB", "mysql": "MySQL"}


class MigrationConfigError(Exception):
    pass


def adopt_romm_settings(env: MutableMapping[str, str]) -> bool:
    driver = env.get("ROMM_DB_DRIVER") or "mariadb"
    if env.get(PREFIX + "HOST") or driver not in ("mariadb", "mysql"):
        return False
    if not env.get("DB_HOST"):
        return False

    env[PREFIX + "DRIVER"] = driver
    for key in ("HOST", "PORT", "NAME", "USER", "PASSWD"):
        if value := env.get("DB_" + key):
            env[PREFIX + key] = value
    return True


def source_url(env: Mapping[str, str]) -> sa.URL:
    import sqlalchemy as sa

    missing = [
        PREFIX + key for key in ("HOST", "USER", "PASSWD") if not env.get(PREFIX + key)
    ]
    if missing:
        raise MigrationConfigError(
            "Which database? Set DB_HOST, DB_USER and DB_PASSWD in .env, "
            "or give --from mariadb://USER@HOST/romm. "
            f"Missing: {', '.join(missing)}"
        )

    driver = env.get(PREFIX + "DRIVER") or "mariadb"
    if driver not in DRIVERS:
        raise MigrationConfigError(
            f"{PREFIX}DRIVER must be one of {', '.join(DRIVERS)}"
        )

    port = env.get(PREFIX + "PORT") or PORTS[driver]
    if not port.isdigit():
        raise MigrationConfigError(f"{PREFIX}PORT must be a number")

    host = env[PREFIX + "HOST"]
    if host == "localhost" and driver != "postgresql":
        host = "127.0.0.1"

    return sa.URL.create(
        drivername=DRIVERS[driver],
        username=env[PREFIX + "USER"],
        password=env[PREFIX + "PASSWD"],
        host=host,
        port=int(port),
        database=env.get(PREFIX + "NAME") or "romm",
    )

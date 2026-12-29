from collections.abc import Callable, Mapping, MutableMapping
from typing import Any, Protocol

from .settings import (
    DRIVERS,
    ENGINE_NAMES,
    PORTS,
    PREFIX,
    PROMISE,
    MigrationConfigError,
    source_url,
)

TYPE_IT = "Type the name myself"
AGAIN = "Enter the login details again"
SETTINGS_INTRO = (
    "RomM finds its database through settings in .env or the environment.\n"
    "Each question below names the setting it fills in, such as DB_HOST.\n"
    f"{PROMISE}"
)
NEXT = "Everything is ready. What next?"
CHECK = "Check my database for problems (changes nothing)"
COPY = "Copy it to PostgreSQL"
QUIT = "Quit"
ENGINES = ["mariadb", "mysql"]
SERVER_DATABASE = {"postgresql": "postgres"}
SYSTEM_DATABASES = {
    "information_schema",
    "mysql",
    "performance_schema",
    "postgres",
    "sys",
}

Validate = Callable[[str], bool | str]


class Prompter(Protocol):
    def select(self, message: str, choices: list[str], default: str = "") -> str: ...

    def text(
        self, message: str, default: str = "", validate: Validate | None = None
    ) -> str: ...

    def password(self, message: str, validate: Validate | None = None) -> str: ...


class Terminal:
    def __init__(self, **io: Any) -> None:
        self.io = io

    def select(self, message: str, choices: list[str], default: str = "") -> str:
        import questionary

        preselected = default if default in choices else None
        question = questionary.select(
            message, choices=choices, default=preselected, **self.io
        )
        return str(question.unsafe_ask())

    def text(
        self, message: str, default: str = "", validate: Validate | None = None
    ) -> str:
        import questionary

        question = questionary.text(
            message, default=default, validate=validate, **self.io
        )
        return str(question.unsafe_ask()).strip()

    def password(self, message: str, validate: Validate | None = None) -> str:
        import questionary

        question = questionary.password(message, validate=validate, **self.io)
        return str(question.unsafe_ask())


def is_port(text: str) -> bool | str:
    return text.isdigit() or "The port must be a number"


def is_given(text: str) -> bool | str:
    return bool(text) or "Type the password for this user"


def list_databases(env: Mapping[str, str]) -> list[str]:
    import sqlalchemy as sa

    url = source_url(env)
    backend = url.get_backend_name()
    everything = SERVER_DATABASE.get(backend, "information_schema")
    query = (
        "SELECT datname FROM pg_database WHERE datallowconn AND NOT datistemplate"
        if backend == "postgresql"
        else "SHOW DATABASES"
    )
    engine = sa.create_engine(
        url.set(database=everything),
        hide_parameters=True,
        connect_args={"connect_timeout": 5},
    )
    try:
        with engine.connect() as conn:
            names = conn.exec_driver_sql(query).scalars().all()
    finally:
        engine.dispose()
    return sorted(set(names) - SYSTEM_DATABASES)


def _ask_login(
    env: MutableMapping[str, str],
    ui: Prompter,
    prefix: str,
    label: str,
    port: str,
    user: str,
) -> None:
    env[prefix + "HOST"] = ui.text(
        f"{label} host (DB_HOST)", env.get(prefix + "HOST") or "localhost"
    )
    env[prefix + "PORT"] = ui.text(
        f"{label} port (DB_PORT)", env.get(prefix + "PORT") or port, is_port
    )
    env[prefix + "USER"] = ui.text(
        f"{label} user (DB_USER)", env.get(prefix + "USER") or user
    )
    kept = env.get(prefix + "PASSWD")
    hint = ", press Enter to use the one in your settings" if kept else ""
    message = f"{label} password (DB_PASSWD{hint})"
    if typed := ui.password(message, None if kept else is_given) or kept:
        env[prefix + "PASSWD"] = typed


def _ask_database(
    env: MutableMapping[str, str],
    ui: Prompter,
    prefix: str,
    driver: str,
    question: str,
    ask_login: Callable[[], None],
) -> None:
    default = env.get(prefix + "NAME") or "romm"
    while True:
        ask_login()
        login = {
            PREFIX + key: env.get(prefix + key, "")
            for key in ("HOST", "PORT", "USER", "PASSWD")
        }
        try:
            names = list_databases({**login, PREFIX + "DRIVER": driver})
        except Exception as exc:
            print("❌", str(getattr(exc, "orig", exc)).partition("\n")[0])
            if ui.select("Could not log in. What now?", [AGAIN, QUIT]) == QUIT:
                raise KeyboardInterrupt from exc
            env.pop(prefix + "PASSWD", None)
            continue
        host, port = env[prefix + "HOST"], env[prefix + "PORT"]
        user = env[prefix + "USER"]
        print(f"✅ Connected to {ENGINE_NAMES[driver]} at {host}:{port} as {user}")
        chosen = TYPE_IT
        if names:
            chosen = ui.select(question, [*names, TYPE_IT], default)
        if chosen == TYPE_IT:
            chosen = ui.text(question, default)
        env[prefix + "NAME"] = chosen
        return


def ask_databases(env: MutableMapping[str, str], ui: Prompter) -> None:
    print(f"\n{SETTINGS_INTRO}")
    print("\nThe database to move. Press Enter to keep the value shown.")
    driver = ui.select(
        "Which kind of database is it? (ROMM_DB_DRIVER)",
        ENGINES,
        env.get(PREFIX + "DRIVER") or "mariadb",
    )
    if driver not in DRIVERS:
        raise MigrationConfigError(f"Unknown engine {driver}")
    env[PREFIX + "DRIVER"] = driver
    old = "MariaDB" if driver == "mariadb" else "MySQL"
    _ask_database(
        env,
        ui,
        PREFIX,
        driver,
        "Database to move (DB_NAME)",
        lambda: _ask_login(env, ui, PREFIX, old, PORTS[driver], "romm"),
    )

    print("\nWhere to copy it. Make an empty PostgreSQL database first.")
    if env.get("ROMM_DB_DRIVER") != "postgresql":
        for key in ("HOST", "PORT", "NAME", "USER", "PASSWD"):
            env.pop("DB_" + key, None)
    env["ROMM_DB_DRIVER"] = "postgresql"
    _ask_database(
        env,
        ui,
        "DB_",
        "postgresql",
        "Database to copy into (DB_NAME)",
        lambda: _ask_login(env, ui, "DB_", "PostgreSQL", PORTS["postgresql"], "romm"),
    )


def ready_menu(ui: Prompter) -> str:
    return ui.select(NEXT, [CHECK, COPY, QUIT])

import io
import os
import subprocess  # nosec B404
import sys
from pathlib import Path

import pytest
from prompt_toolkit.input import create_pipe_input
from prompt_toolkit.output import DummyOutput
from tools.db_migration import cli, commands, interactive
from tools.db_migration.settings import PROMISE, MigrationConfigError, source_url


@pytest.fixture(autouse=True)
def own_name_and_no_env_file(monkeypatch):
    monkeypatch.setattr(cli, "NAME", "romm-migrate")
    monkeypatch.setattr(cli, "load_env_file", lambda: None)


@pytest.fixture
def ran(monkeypatch):
    calls: list[tuple[str, bool]] = []

    def execute(action: str, *, confirm: bool) -> int:
        calls.append((action, confirm))
        return 0

    monkeypatch.setattr(commands, "execute", execute)
    keys = ("DRIVER", "HOST", "PORT", "USER", "PASSWD", "NAME")
    for name in [f"MIGRATE_FROM_DB_{key}" for key in keys] + ["MIGRATE_STRIP_NUL"]:
        monkeypatch.setenv(name, "")
        monkeypatch.delenv(name)
    for name in ("ROMM_DB_DRIVER", "DB_HOST", "DB_PORT", "DB_USER", "DB_NAME"):
        monkeypatch.setenv(name, os.environ.get(name, ""))
    monkeypatch.setenv("DB_PASSWD", os.environ.get("DB_PASSWD", ""))
    monkeypatch.setenv("ROMM_DB_DRIVER", "postgresql")
    return calls


@pytest.fixture
def romm_on_mariadb(ran, monkeypatch):
    monkeypatch.setenv("ROMM_DB_DRIVER", "mariadb")
    monkeypatch.setenv("DB_HOST", "old-db")
    monkeypatch.setenv("DB_PORT", "3307")
    monkeypatch.setenv("DB_NAME", "library")
    monkeypatch.setenv("DB_USER", "root")
    monkeypatch.setenv("DB_PASSWD", "old-secret")
    return ran


def test_romms_own_settings_are_the_old_database(romm_on_mariadb):
    assert cli.main(["check"]) == 0

    assert os.environ["MIGRATE_FROM_DB_HOST"] == "old-db"
    assert os.environ["MIGRATE_FROM_DB_PORT"] == "3307"
    assert os.environ["MIGRATE_FROM_DB_NAME"] == "library"
    assert os.environ["MIGRATE_FROM_DB_USER"] == "root"
    assert os.environ["MIGRATE_FROM_DB_PASSWD"] == "old-secret"
    assert os.environ["MIGRATE_FROM_DB_DRIVER"] == "mariadb"


def test_migration_settings_win_over_romms_own(romm_on_mariadb, monkeypatch):
    monkeypatch.setenv("MIGRATE_FROM_DB_HOST", "elsewhere")

    assert cli.main(["check"]) == 0

    assert os.environ["MIGRATE_FROM_DB_HOST"] == "elsewhere"
    assert "MIGRATE_FROM_DB_USER" not in os.environ


def test_naming_the_new_database_keeps_the_old_one(romm_on_mariadb, monkeypatch):
    monkeypatch.setattr("sys.stdin", io.StringIO())

    assert cli.main(["run", "--to", "postgresql://new:fresh@pg/romm"]) == 0

    assert os.environ["MIGRATE_FROM_DB_HOST"] == "old-db"
    assert os.environ["MIGRATE_FROM_DB_PASSWD"] == "old-secret"
    assert os.environ["DB_HOST"] == "pg"
    assert os.environ["DB_PASSWD"] == "fresh"


def test_the_old_password_is_never_tried_on_the_new_database(
    romm_on_mariadb, capsys, monkeypatch
):
    monkeypatch.setattr("sys.stdin", io.StringIO())

    assert cli.main(["run", "--to", "postgresql://new@pg/romm"]) == 2

    assert "DB_PASSWD" in capsys.readouterr().err
    assert romm_on_mariadb == []


@pytest.mark.parametrize("command", ["run", "verify"])
def test_copying_needs_to_know_where_to(romm_on_mariadb, capsys, command):
    assert cli.main([command]) == 2

    assert "--to postgresql://" in capsys.readouterr().err
    assert romm_on_mariadb == []


def test_help_explains_the_fields_of_a_database_tool(capsys):
    assert cli.main(["help", "settings"]) == 0

    out = capsys.readouterr().out
    for word in (
        "Server Host",
        "DB_HOST",
        "Port",
        "DB_PORT",
        "Database",
        "DB_NAME",
        "Username",
        "DB_USER",
        "Password",
        "DB_PASSWD",
        "ROMM_DB_DRIVER",
        "MIGRATE_FROM_",
        ".env",
    ):
        assert word in out
    assert len(out.splitlines()) <= 24
    assert max(map(len, out.splitlines())) <= 80


def test_help_says_where_to_start_with_the_name_you_typed(capsys, monkeypatch):
    monkeypatch.setattr(cli, "NAME", "scripts/romm-migrate")

    cli.main(["help"])

    out = capsys.readouterr().out
    assert out.startswith("RomM migrator tool v1.0.0")
    assert "Three ways to run it" in out
    assert "scripts/romm-migrate interactive" in out
    assert "scripts/romm-migrate run --to postgresql://" in out
    assert "not built yet" in out
    assert "scripts/romm-migrate run -h" in out
    assert "scripts/romm-migrate help settings" in out


def test_no_command_introduces_itself_then_says_where_you_are(ran, capsys, monkeypatch):
    def examine(name: str, *, as_json: bool) -> int:
        print("{}" if as_json else "Where you are")
        return 1

    monkeypatch.setattr(commands, "examine", examine)

    assert cli.main([]) == 1
    out = capsys.readouterr().out
    assert out.index("RomM migrator tool") < out.index("Where you are")
    assert "Three ways to run it" in out and "Commands" in out
    assert "It assumes" not in out

    cli.main(["--json"])
    assert capsys.readouterr().out.strip() == "{}"


class Answers:
    def __init__(self, **given: list[str]) -> None:
        self.given = given
        self.offered: dict[str, list[str]] = {}
        self.asked: list[str] = []
        self.required: list[str] = []

    def _next(self, message: str, default: str) -> str:
        self.asked.append(message)
        queued = self.given.get(message.partition(" (")[0], [])
        return queued.pop(0) if queued else default

    def select(self, message: str, choices: list[str], default: str = "") -> str:
        self.offered[message.partition(" (")[0]] = choices
        return self._next(message, default if default in choices else choices[0])

    def text(self, message: str, default: str = "", validate=None) -> str:
        return self._next(message, default)

    def password(self, message: str, validate=None) -> str:
        if validate:
            self.required.append(message.partition(" (")[0])
        return self._next(message, "")


@pytest.fixture
def on_a_terminal(monkeypatch):
    stdin = io.StringIO()
    stdin.isatty = lambda: True  # type: ignore[method-assign]
    monkeypatch.setattr("sys.stdin", stdin)


@pytest.fixture
def servers(monkeypatch):
    monkeypatch.setattr(interactive, "list_databases", lambda env: ["library", "romm"])


def answering(monkeypatch, **given: list[str]) -> Answers:
    ui = Answers(**given)
    monkeypatch.setattr(interactive, "Terminal", lambda: ui)
    return ui


@pytest.fixture
def ready(monkeypatch):
    monkeypatch.setattr(commands, "examine", lambda name, *, as_json: 0)


COPY = {interactive.NEXT: [interactive.COPY]}


def test_interactive_keeps_what_you_already_have(
    romm_on_mariadb, on_a_terminal, servers, ready, monkeypatch
):
    answers = {"PostgreSQL password": ["fresh"], "PostgreSQL host": ["pg"]}
    ui = answering(monkeypatch, **answers, **COPY)

    assert cli.main(["interactive"]) == 0

    assert os.environ["MIGRATE_FROM_DB_HOST"] == "old-db"
    assert os.environ["MIGRATE_FROM_DB_PORT"] == "3307"
    assert os.environ["MIGRATE_FROM_DB_NAME"] == "library"
    assert os.environ["MIGRATE_FROM_DB_PASSWD"] == "old-secret"
    assert os.environ["DB_HOST"] == "pg"
    assert os.environ["DB_PORT"] == "5432"
    assert os.environ["DB_NAME"] == "romm"
    assert os.environ["DB_USER"] == "romm"
    assert os.environ["DB_PASSWD"] == "fresh"
    assert os.environ["ROMM_DB_DRIVER"] == "postgresql"
    assert romm_on_mariadb == [("run", True)]
    assert ui.offered["Database to move"] == ["library", "romm", interactive.TYPE_IT]


def test_interactive_checks_then_comes_back_to_the_menu(
    romm_on_mariadb, on_a_terminal, servers, ready, monkeypatch
):
    choices = [interactive.CHECK, interactive.QUIT]
    answering(monkeypatch, **{interactive.NEXT: choices})

    assert cli.main(["interactive"]) == 0
    assert romm_on_mariadb == [("check", False)]


def test_interactive_never_offers_the_mariadb_password_to_postgresql(
    romm_on_mariadb, on_a_terminal, servers, ready, monkeypatch
):
    answering(monkeypatch, **{interactive.NEXT: [interactive.QUIT]})

    cli.main(["interactive"])

    assert "DB_PASSWD" not in os.environ


def test_a_login_that_fails_can_be_entered_again(
    ran, on_a_terminal, ready, monkeypatch, capsys
):
    tries: list[str] = []

    def list_databases(env):
        tries.append(env["MIGRATE_FROM_DB_PASSWD"])
        if tries[-1] == "wrong":
            raise MigrationConfigError("Access denied")
        return ["romm"]

    monkeypatch.setattr(interactive, "list_databases", list_databases)
    monkeypatch.delenv("DB_PASSWD")
    answering(
        monkeypatch,
        **{
            "MariaDB password": ["wrong", "right"],
            "Could not log in. What now?": [interactive.AGAIN],
            "PostgreSQL password": ["new"],
            interactive.NEXT: [interactive.QUIT],
        },
    )

    assert cli.main(["interactive"]) == 0
    assert tries == ["wrong", "right", "new"]
    assert "Access denied" in capsys.readouterr().out


def test_each_login_that_works_gets_a_green_tick(
    romm_on_mariadb, on_a_terminal, servers, ready, monkeypatch, capsys
):
    answering(monkeypatch, **{interactive.NEXT: [interactive.QUIT]})

    cli.main(["interactive"])

    out = capsys.readouterr().out
    assert "✅ Connected to MariaDB at old-db:3307 as root" in out
    assert "✅ Connected to PostgreSQL at" in out
    assert "old-secret" not in out


def test_after_a_failed_login_you_can_only_retry_or_leave(
    ran, on_a_terminal, ready, monkeypatch
):
    def unreachable(env):
        raise MigrationConfigError("no route")

    monkeypatch.setattr(interactive, "list_databases", unreachable)
    ui = answering(monkeypatch, **{"Could not log in. What now?": [interactive.QUIT]})

    assert cli.main(["interactive"]) == 130
    assert ui.offered["Could not log in. What now?"] == [
        interactive.AGAIN,
        interactive.QUIT,
    ]


def test_every_question_names_the_setting_it_fills(
    romm_on_mariadb, on_a_terminal, servers, ready, monkeypatch, capsys
):
    ui = answering(monkeypatch, **{interactive.NEXT: [interactive.QUIT]})

    cli.main(["interactive"])

    assert "settings in .env" in capsys.readouterr().out
    questions = " ".join(ui.asked)
    for setting in ("ROMM_DB_DRIVER", "DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWD"):
        assert f"({setting}" in questions
    assert "(DB_NAME)" in questions
    assert ui.required == ["PostgreSQL password"]


def test_interactive_stops_when_something_is_not_ready(
    romm_on_mariadb, on_a_terminal, servers, monkeypatch
):
    monkeypatch.setattr(commands, "examine", lambda name, *, as_json: 1)
    answering(monkeypatch)

    assert cli.main(["interactive"]) == 1
    assert romm_on_mariadb == []


def test_interactive_needs_a_terminal(ran, capsys, monkeypatch):
    monkeypatch.setattr("sys.stdin", io.StringIO())

    assert cli.main(["interactive"]) == 2
    assert "needs a terminal" in capsys.readouterr().err


def test_leaving_part_way_is_not_a_crash(ran, on_a_terminal, capsys, monkeypatch):
    class Leaves(Answers):
        def select(self, message, choices, default=""):
            raise KeyboardInterrupt

    monkeypatch.setattr(interactive, "Terminal", Leaves)

    assert cli.main(["interactive"]) == 130
    assert "Stopped" in capsys.readouterr().err


def test_the_real_menus_move_with_the_arrow_keys():
    with create_pipe_input() as keys:
        keys.send_text("\x1b[B\r")
        keys.send_text("typed\r")
        ui = interactive.Terminal(input=keys, output=DummyOutput())

        assert ui.select("Engine", ["mariadb", "mysql"], "mariadb") == "mysql"
        assert ui.text("Host") == "typed"


@pytest.mark.parametrize("driver", ["mariadb", "mysql"])
def test_localhost_means_the_network_as_it_does_in_database_tools(driver):
    url = source_url(
        {
            "MIGRATE_FROM_DB_DRIVER": driver,
            "MIGRATE_FROM_DB_HOST": "localhost",
            "MIGRATE_FROM_DB_USER": "root",
            "MIGRATE_FROM_DB_PASSWD": "x",
        }
    )

    assert url.host == "127.0.0.1"


def test_no_command_says_where_you_are(ran, monkeypatch):
    seen: list[bool] = []

    def examine(name: str, *, as_json: bool) -> int:
        seen.append(as_json)
        return 0

    monkeypatch.setattr(commands, "examine", examine)

    cli.main([])
    cli.main(["doctor", "--json"])

    assert seen == [False, True]


@pytest.mark.parametrize("argv", [["help"], ["--help"], ["-h"]])
def test_asking_for_help_lists_the_commands(ran, capsys, argv):
    assert cli.main(argv) == 0

    out = capsys.readouterr().out
    for word in ("Three ways", "Commands", "check", "run", "verify"):
        assert word in out
    assert ran == []


@pytest.mark.parametrize("argv", [["help", "run"], ["run", "--help"], ["run", "-h"]])
def test_each_command_has_its_own_help_with_examples(ran, capsys, argv):
    assert cli.main(argv) == 0

    out = capsys.readouterr().out
    for word in ("romm-migrate run", "--from", "--to", "--yes", "Examples"):
        assert word in out
    assert ran == []


def test_a_command_without_options_has_no_empty_sections(ran, capsys):
    assert cli.main(["interactive", "--help"]) == 0

    out = capsys.readouterr().out
    assert "romm-migrate interactive" in out
    for word in ("[options]", "Options", "none", "Examples"):
        assert word not in out


def test_help_offers_each_command_only_its_own_options(ran, capsys):
    cli.main(["help", "check"])

    out = capsys.readouterr().out
    assert "--from" in out and "--to" not in out and "--yes" not in out


@pytest.mark.parametrize("argv", [["--help"], ["help", "run"], ["--version"]])
def test_help_works_when_the_database_libraries_do_not(argv):
    script = (
        "import sys\n"
        "for name in ('sqlalchemy', 'alembic', 'psycopg', 'mariadb', 'config'):\n"
        "    sys.modules[name] = None\n"
        "from tools.db_migration.cli import main\n"
        f"sys.exit(main({argv!r}))\n"
    )

    done = subprocess.run(  # nosec B603
        [sys.executable, "-c", script],
        cwd=Path(__file__).resolve().parents[2],
        capture_output=True,
        text=True,
    )

    assert done.returncode == 0, done.stderr
    assert done.stdout.strip()


def test_the_introduction_states_what_it_assumes(capsys):
    cli.main(["help"])

    out = capsys.readouterr().out
    assumed = out[out.index("It assumes") : out.index("Three ways")]
    for word in (
        "empty PostgreSQL",
        "does not create",
        "does not delete",
        "compatible version",
        "romm-migrate help versions",
        "shut down",
        "does not move files",
        "once",
    ):
        assert word in assumed


@pytest.mark.parametrize("assumed", [True, False])
def test_the_introduction_promises_to_keep_logins_out_of_files(assumed):
    assert PROMISE in cli.overview(assumed=assumed)
    assert "never writes your passwords or logins to a file" in PROMISE
    assert PROMISE in interactive.SETTINGS_INTRO


def test_help_explains_versions(capsys):
    assert cli.main(["help", "versions"]) == 0

    out = capsys.readouterr().out
    assert "romm-migrate doctor" in out
    assert "behind" in out and "newer" in out
    assert max(map(len, out.splitlines())) <= 80


@pytest.mark.parametrize(
    ("topic", "limit"), [([], 32), (["check"], 24), (["run"], 24), (["verify"], 24)]
)
def test_help_stays_short(capsys, topic, limit):
    cli.main(["help", *topic])
    lines = capsys.readouterr().out.splitlines()

    assert len(lines) <= limit
    assert max(map(len, lines)) <= 80


@pytest.mark.parametrize(
    ("argv", "said"),
    [
        (["rnu"], "Did you mean run?"),
        (["check", "--yes"], "check does not take --yes"),
        (["run", "--nope"], "--nope"),
        (["run", "--from"], "--from"),
        (["run", "--from", "not a url"], "--from"),
        (["run", "--from", "sqlite:///x.db"], "mariadb, mysql, postgresql"),
    ],
)
def test_a_mistake_is_named_and_nothing_runs(ran, capsys, argv, said):
    assert cli.main(argv) == 2

    err = capsys.readouterr().err
    assert said in err
    assert "romm-migrate help" in err
    assert ran == []


def test_version_is_printed(ran, capsys):
    assert cli.main(["--version"]) == 0

    assert capsys.readouterr().out.strip()


def test_urls_become_the_settings_the_tool_reads(ran):
    argv = ["run", "--from", "mariadb://old:p%40ss@db:3307/library"]
    argv += ["--to", "postgresql://new:secret@pg/romm2", "--strip-nul", "--yes"]

    assert cli.main(argv) == 0

    assert os.environ["MIGRATE_FROM_DB_HOST"] == "db"
    assert os.environ["MIGRATE_FROM_DB_PORT"] == "3307"
    assert os.environ["MIGRATE_FROM_DB_USER"] == "old"
    assert os.environ["MIGRATE_FROM_DB_PASSWD"] == "p@ss"
    assert os.environ["MIGRATE_FROM_DB_NAME"] == "library"
    assert os.environ["MIGRATE_STRIP_NUL"] == "true"
    assert os.environ["ROMM_DB_DRIVER"] == "postgresql"
    assert os.environ["DB_HOST"] == "pg"
    assert os.environ["DB_PORT"] == "5432"
    assert os.environ["DB_NAME"] == "romm2"
    assert ran == [("run", False)]


def test_run_asks_first_unless_told_not_to(ran):
    cli.main(["run"])
    cli.main(["run", "-y"])
    cli.main(["check"])

    assert ran == [("run", True), ("run", False), ("check", False)]


def test_a_url_without_a_password_asks_for_one(ran, monkeypatch):
    terminal = io.StringIO()
    terminal.isatty = lambda: True  # type: ignore[method-assign]
    monkeypatch.setattr("sys.stdin", terminal)
    monkeypatch.setattr("getpass.getpass", lambda prompt: "typed")

    assert cli.main(["check", "--from", "mariadb://old@db/romm"]) == 0

    assert os.environ["MIGRATE_FROM_DB_PASSWD"] == "typed"


def test_a_missing_password_without_a_terminal_names_the_variable(
    ran, capsys, monkeypatch
):
    monkeypatch.setattr("sys.stdin", io.StringIO())

    assert cli.main(["check", "--from", "mariadb://old@db/romm"]) == 2

    assert "MIGRATE_FROM_DB_PASSWD" in capsys.readouterr().err
    assert ran == []


@pytest.mark.parametrize(
    ("answer", "expected"), [("y", True), ("yes", True), ("", False), ("n", False)]
)
def test_only_yes_goes_ahead(monkeypatch, answer, expected):
    terminal = io.StringIO()
    terminal.isatty = lambda: True  # type: ignore[method-assign]
    monkeypatch.setattr("sys.stdin", terminal)
    monkeypatch.setattr("builtins.input", lambda prompt: answer)

    assert commands.agreed("old", "new") is expected


def test_without_a_terminal_it_will_not_copy_unasked(monkeypatch):
    monkeypatch.setattr("sys.stdin", io.StringIO())

    with pytest.raises(MigrationConfigError, match="--yes"):
        commands.agreed("old", "new")

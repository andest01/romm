import argparse
import difflib
import getpass
import os
import sys
from typing import NoReturn

from . import commands, interactive, settings
from .settings import PROMISE

NAME = os.environ.get("ROMM_MIGRATE_NAME", "python -m tools.db_migration")
TITLE = "RomM migrator tool v1.0.0"
SETTINGS_TOPIC = "settings"
VERSIONS_TOPIC = "versions"
COMMANDS = {
    "interactive": "Answer a few questions, then check or copy",
    "doctor": "Show what is ready and what to do next. Changes nothing",
    "check": "Look for problems that would stop the move. Changes nothing",
    "run": "Copy your database to PostgreSQL and verify it",
    "verify": "Compare the two databases again",
    "help": "Show help for a command",
}
OPTIONS = {
    "--from": ("--from <url>", "The database to move. Defaults to your DB_* settings"),
    "--to": ("--to <url>", "The PostgreSQL database to copy into"),
    "--strip-nul": ("--strip-nul", "Remove NUL characters from text as it is copied"),
    "--yes": ("-y, --yes", "Copy without asking you first"),
    "--json": ("--json", "Print the result as JSON, for scripts and agents"),
}
TAKES: dict[str, tuple[str, ...]] = {
    "interactive": (),
    "doctor": ("--from", "--to", "--json"),
    "check": ("--from", "--strip-nul"),
    "run": ("--from", "--to", "--strip-nul", "--yes"),
    "verify": ("--from", "--to", "--strip-nul"),
}
ABOUT = {
    "interactive": (
        "Asks where your database is and where PostgreSQL is. Then you can check\n"
        "your database or copy it. Nothing is copied until you say yes.\n"
        "Choose with the arrow keys. Press Ctrl-C to leave."
    ),
    "doctor": (
        "Connects to both databases and shows what is ready. You also see this\n"
        "when you run the tool with no command. The exit code is 0 when\n"
        "everything is ready."
    ),
    "check": (
        "Reads every row of your database and lists anything that would stop the\n"
        "move. Nothing is written."
    ),
    "run": (
        "Creates RomM's tables in PostgreSQL, copies every row and verifies the copy.\n"
        "Your database is only read. If anything fails, no rows are kept.\n"
        "Stop RomM before you start. If you leave the password out of a URL, the tool\n"
        "asks for it, so it never lands in your shell history."
    ),
    "verify": "Compares every row in the two databases. Nothing is written.",
}
EXAMPLES = {
    "doctor": (
        ("See where you are", "doctor"),
        ("Get the same answer as JSON", "doctor --json"),
    ),
    "check": (
        ("Check the database RomM uses today", "check"),
        (
            "Check another database. You are asked for the password",
            "check --from mariadb://root@localhost:3306/romm",
        ),
    ),
    "run": (
        (
            "Copy the database RomM uses today",
            "run --to postgresql://romm@localhost/romm",
        ),
        (
            "Give both databases",
            "run --from mariadb://u@db/romm --to postgresql://u@pg/romm",
        ),
    ),
    "verify": (
        (
            "Compare them again after a copy",
            "verify --to postgresql://romm@localhost/romm",
        ),
    ),
}
PREFIXES = {"--from": settings.PREFIX, "--to": "DB_"}


class UsageError(Exception):
    pass


class Parser(argparse.ArgumentParser):
    def error(self, message: str) -> NoReturn:
        raise UsageError(message)


def assumptions() -> str:
    return f"""It assumes
  - You made an empty PostgreSQL database. This tool does not create a new one.
  - You keep the old database. This tool does not delete the old one.
  - The old database is at a compatible version. See {NAME} help versions
  - RomM is shut down while the databases copy over.
  - Games, covers and saves on disk stay where they are.
    This tool does not move files.
  - You need this once. After you switch RomM over, you are done with it."""


def overview(*, assumed: bool = True) -> str:
    commands_list = "\n".join(f"  {name:<12} {text}" for name, text in COMMANDS.items())
    listed = f"\n{assumptions()}\n" if assumed else ""
    return f"""{TITLE}
Moves a RomM database from MariaDB or MySQL to PostgreSQL.
{PROMISE}
{listed}
Three ways to run it
  1. Interactive  {NAME} interactive
  2. Arguments    {NAME} run --to postgresql://USER@HOST/romm
  3. Admin page   🚧 not built yet

Commands
{commands_list}

Add -h to any command for more, such as:
  {NAME} run -h
To see which settings it reads:
  {NAME} help settings"""


def settings_help() -> str:
    return f"""Your database today
  The tool reads RomM's settings from .env or the environment. If they point
  at MariaDB or MySQL, that database is the one it moves. A database tool
  names the settings like this:

    Database tool   Setting
    Server Host     DB_HOST
    Port            DB_PORT
    Database        DB_NAME
    Username        DB_USER
    Password        DB_PASSWD
    MariaDB/MySQL   ROMM_DB_DRIVER

  To try other values once, put them before the command:
    DB_USER=root DB_PASSWD=secret {NAME} check

Moving a different database
  Add MIGRATE_FROM_ to the front of each name, such as MIGRATE_FROM_DB_HOST,
  or give --from mariadb://USER@HOST:3306/DATABASE"""


def versions_help() -> str:
    return f"""Versions
  Each RomM database records its layout as a revision number. The tool moves
  a database only if its revision matches the RomM you run the tool from.

  To see yours
    {NAME} doctor
  If it is behind
    Back it up, then start this version of RomM on it once.
    RomM updates the layout as it starts.
  If it is newer
    Run the tool from the version of RomM that last used it."""


def command_help(command: str) -> str:
    if not TAKES[command]:
        return f"Usage\n  {NAME} {command}\n\n{ABOUT[command]}"
    options = "\n".join(
        f"  {shown:<14} {text}" for shown, text in (OPTIONS[o] for o in TAKES[command])
    )
    examples = "\n".join(
        f"  # {title}\n  {NAME} {line}" for title, line in EXAMPLES[command]
    )
    return f"""Usage
  {NAME} {command} [options]

{ABOUT[command]}

Options
{options}

Examples
{examples}"""


def parse(argv: list[str]) -> argparse.Namespace:
    parser = Parser(prog=NAME, add_help=False, allow_abbrev=False)
    parser.add_argument("command", nargs="?")
    parser.add_argument("topic", nargs="?")
    parser.add_argument("-h", "--help", action="store_true")
    parser.add_argument("-v", "--version", action="store_true")
    parser.add_argument("--from", dest="source")
    parser.add_argument("--to", dest="target")
    parser.add_argument("--strip-nul", action="store_true")
    parser.add_argument("-y", "--yes", action="store_true")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args(argv)
    args.bare = args.command is None and not (args.help or args.version)
    if args.bare:
        args.command = "doctor"

    topics = [*COMMANDS, SETTINGS_TOPIC, VERSIONS_TOPIC]
    for name, known in ((args.command, COMMANDS), (args.topic, topics)):
        if name is not None and name not in known:
            close = difflib.get_close_matches(name, COMMANDS, n=1)
            hint = f" Did you mean {close[0]}?" if close else ""
            raise UsageError(f"Unknown command '{name}'.{hint}")
    if args.topic and args.command != "help":
        raise UsageError(f"{args.command} takes no argument '{args.topic}'")

    given = {
        "--from": args.source,
        "--to": args.target,
        "--strip-nul": args.strip_nul,
        "--yes": args.yes,
        "--json": args.json,
    }
    for option, value in given.items():
        if value and args.command in TAKES and option not in TAKES[args.command]:
            raise UsageError(f"{args.command} does not take {option}")
    return args


def use_url(option: str, text: str) -> None:
    import sqlalchemy as sa

    try:
        url = sa.make_url(text)
    except (sa.exc.ArgumentError, ValueError) as exc:
        raise UsageError(
            f"{option} needs a URL like mariadb://user@host:3306/romm"
        ) from exc
    driver = url.get_backend_name()
    if driver not in settings.DRIVERS or not url.host:
        raise UsageError(
            f"{option} needs a host and one of {', '.join(settings.DRIVERS)}"
        )

    prefix = PREFIXES[option]
    if option == "--to" and os.environ.get("ROMM_DB_DRIVER", "mariadb") != driver:
        os.environ.pop("DB_PASSWD", None)
    os.environ["ROMM_DB_DRIVER" if option == "--to" else prefix + "DRIVER"] = driver
    os.environ[prefix + "HOST"] = url.host
    os.environ[prefix + "PORT"] = str(url.port or settings.PORTS[driver])
    os.environ[prefix + "NAME"] = url.database or "romm"
    if url.username:
        os.environ[prefix + "USER"] = url.username

    if url.password is not None:
        os.environ[prefix + "PASSWD"] = str(url.password)
    elif not os.environ.get(prefix + "PASSWD"):
        if not sys.stdin.isatty():
            raise UsageError(f"Set {prefix}PASSWD, or put the password in {option}")
        os.environ[prefix + "PASSWD"] = getpass.getpass(f"Password for {option}: ")


def load_env_file() -> None:
    from dotenv import load_dotenv

    load_dotenv()


def main(argv: list[str] | None = None) -> int:
    try:
        return dispatch(argv)
    except (KeyboardInterrupt, EOFError):
        print("\nStopped. Your database was not changed.", file=sys.stderr)
        return 130


def dispatch(argv: list[str] | None) -> int:
    try:
        args = parse(sys.argv[1:] if argv is None else argv)
        if args.version:
            print(TITLE)
            return 0
        topic = args.topic if args.command == "help" else args.command
        if args.help or args.command in (None, "help"):
            if topic == SETTINGS_TOPIC:
                print(settings_help())
            elif topic == VERSIONS_TOPIC:
                print(versions_help())
            else:
                print(command_help(topic) if topic in TAKES else overview())
            return 0

        if args.command == "interactive" and not sys.stdin.isatty():
            raise UsageError("interactive needs a terminal. Use run --yes instead")
        if args.bare and not args.json:
            print(overview(assumed=False), end="\n\n", flush=True)

        load_env_file()
        if args.source:
            use_url("--from", args.source)
        elif settings.adopt_romm_settings(os.environ):
            if args.command in ("run", "verify") and not args.target:
                raise UsageError(
                    "Say where PostgreSQL is: --to postgresql://USER@HOST/romm"
                )
        if args.target:
            use_url("--to", args.target)
        if args.strip_nul:
            os.environ["MIGRATE_STRIP_NUL"] = "true"
    except UsageError as exc:
        print(f"{exc}\nRun '{NAME} help' to see how to use it.", file=sys.stderr)
        return 2

    try:
        if args.command == "doctor":
            return commands.examine(NAME, as_json=args.json)
        if args.command == "interactive":
            return guided()
        return commands.execute(
            args.command, confirm=args.command == "run" and not args.yes
        )
    except ImportError as exc:
        print(f"The tool could not load something it needs: {exc}", file=sys.stderr)
        if not args.bare:
            print(f"\n{overview()}", file=sys.stderr)
        return 2


def guided() -> int:
    print(TITLE)
    ui = interactive.Terminal()
    interactive.ask_databases(os.environ, ui)
    print()
    if status := commands.examine(NAME, as_json=False):
        return status
    print()
    while (choice := interactive.ready_menu(ui)) != interactive.QUIT:
        if choice == interactive.COPY:
            return commands.execute("run", confirm=True)
        commands.execute("check", confirm=False)
    return 0

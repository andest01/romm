import json
from dataclasses import asdict, dataclass
from typing import TYPE_CHECKING

from .settings import ENGINE_NAMES

if TYPE_CHECKING:
    import sqlalchemy as sa

LABELS = {"ok": "✅ OK", "todo": "📝 TO DO", "blocked": "❌ BLOCKED"}
CAN_CREATE = """
SELECT has_schema_privilege(current_schema(), 'CREATE')
   AND (has_database_privilege(current_database(), 'CREATE')
        OR EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm'))
"""


@dataclass(frozen=True)
class Check:
    name: str
    status: str
    detail: str
    fix: str = ""


@dataclass(frozen=True)
class Report:
    checks: list[Check]
    next_step: str

    @property
    def ready(self) -> bool:
        return all(check.status == "ok" for check in self.checks)


def render(report: Report) -> str:
    lines = ["Where you are", ""]
    for check in report.checks:
        lines.append(f"  {LABELS[check.status]:<10} {check.name}: {check.detail}")
        if check.fix:
            lines.append(f"{'':<14}{check.fix}")
    verdict = "✅ Ready to go." if report.ready else "❌ Not ready yet."
    lines += ["", verdict, "", "Next", f"  {report.next_step}"]
    return "\n".join(lines)


def as_json(report: Report) -> str:
    return json.dumps(
        {
            "ready": report.ready,
            "next": report.next_step,
            "checks": [asdict(check) for check in report.checks],
        },
        indent=2,
    )


def where(url: "sa.URL") -> str:
    engine = ENGINE_NAMES[url.get_backend_name()]
    return f"{engine} {url.database} on {url.host}:{url.port}"


def _reason(exc: Exception) -> str:
    return str(getattr(exc, "orig", exc)).partition("\n")[0]


def _old(url: "sa.URL") -> list[Check]:
    import sqlalchemy as sa

    from . import schema

    engine = sa.create_engine(url, hide_parameters=True)
    try:
        with engine.connect() as conn:
            revision = schema.database_revision(conn)
    except sa.exc.SQLAlchemyError as exc:
        return [
            Check(
                "old database",
                "blocked",
                f"cannot connect to {where(url)}",
                _reason(exc),
            )
        ]
    finally:
        engine.dispose()

    checks = [Check("old database", "ok", f"connected to {where(url)}")]
    if revision is None:
        checks.append(
            Check(
                "version",
                "blocked",
                "this is not a RomM database",
                "Check the database name",
            )
        )
    elif revision == schema.code_revision():
        checks.append(Check("version", "ok", "matches this RomM"))
    else:
        behind = schema.migrations_behind(revision)
        detail = (
            "made by a newer version of RomM, or by a fork"
            if behind is None
            else f"{behind} migrations behind this RomM"
        )
        fix = "Back it up, then start this version of RomM on it once"
        checks.append(Check("version", "blocked", detail, fix))
    return checks


def _new(url: "sa.URL") -> Check:
    import sqlalchemy as sa

    from .runner import _already_migrated, _holds_data

    name = "new database"
    engine = sa.create_engine(url, hide_parameters=True)
    try:
        with engine.connect() as conn:
            if url.get_backend_name() == "postgresql" and not conn.scalar(
                sa.text(CAN_CREATE)
            ):
                fix = f"ALTER DATABASE {url.database} OWNER TO {url.username};"
                return Check(name, "blocked", "this login cannot create tables", fix)
            if _already_migrated(conn):
                return Check(name, "blocked", "an earlier copy already filled it")
            if sa.inspect(conn).has_table("users") and _holds_data(conn):
                return Check(name, "blocked", "it already holds users or games")
    except sa.exc.SQLAlchemyError as exc:
        return Check(name, "blocked", f"cannot connect to {where(url)}", _reason(exc))
    finally:
        engine.dispose()
    return Check(name, "ok", f"{where(url)} is empty and ready")


def examine(source: "sa.URL | None", target: "sa.URL | None", name: str) -> Report:
    if source is None:
        missing = Check(
            "old database",
            "todo",
            "no settings found",
            "Set DB_* in .env, or give --from",
        )
        return Report([missing], f"{name} help settings")

    checks = _old(source)
    if target is None:
        fix = "Add --to postgresql://USER@HOST/romm"
        checks.append(
            Check("new database", "todo", "you have not said where it is", fix)
        )
    else:
        checks.append(_new(target))

    if checks[0].status != "ok":
        next_step = f"{name} help settings"
    elif blocked := [c for c in checks if c.status == "blocked"]:
        next_step = blocked[0].fix or blocked[0].detail
    elif target is None:
        next_step = f"{name} --to postgresql://USER@HOST/romm"
    else:
        import sqlalchemy as sa

        shown = sa.URL.create(
            target.get_backend_name(),
            username=target.username,
            host=target.host,
            port=target.port,
            database=target.database,
        )
        next_step = f"{name} run --to {shown.render_as_string()}"
    return Report(checks, next_step)

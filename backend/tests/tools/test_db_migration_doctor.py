import json

import sqlalchemy as sa
from tools.db_migration import doctor

READY = doctor.Report(
    [doctor.Check("old database", "ok", "MariaDB romm on db:3306")], "romm-migrate run"
)
STUCK = doctor.Report(
    [
        doctor.Check("old database", "ok", "MariaDB romm on db:3306"),
        doctor.Check("new database", "todo", "not named yet", "Add --to"),
        doctor.Check("version", "blocked", "2 behind", "Upgrade it first"),
    ],
    "Upgrade it first",
)


def test_a_report_is_ready_only_when_everything_is_ok():
    assert READY.ready
    assert not STUCK.ready


def test_the_text_says_where_you_are_and_what_to_do_next():
    text = doctor.render(STUCK)

    for word in (
        "OK",
        "TO DO",
        "BLOCKED",
        "old database",
        "2 behind",
        "Upgrade it first",
        "Not ready",
        "Next",
    ):
        assert word in text
    assert "Ready to go" in doctor.render(READY)


def test_each_state_has_its_own_mark_beside_the_word():
    text = doctor.render(STUCK)

    for line in ("✅ OK", "📝 TO DO", "❌ BLOCKED", "❌ Not ready yet."):
        assert line in text
    assert "✅ Ready to go." in doctor.render(READY)


def test_agents_get_the_same_answer_as_json():
    answer = json.loads(doctor.as_json(STUCK))

    assert answer["ready"] is False
    assert answer["next"] == "Upgrade it first"
    assert answer["checks"][2] == {
        "name": "version",
        "status": "blocked",
        "detail": "2 behind",
        "fix": "Upgrade it first",
    }


def test_the_suggested_command_has_no_password_placeholder(monkeypatch):
    fine = doctor.Check("database", "ok", "fine")
    monkeypatch.setattr(doctor, "_old", lambda url: [fine])
    monkeypatch.setattr(doctor, "_new", lambda url: fine)
    url = sa.make_url("postgresql+psycopg://romm:secret@localhost:5432/romm")

    report = doctor.examine(url, url, "romm-migrate")

    assert report.next_step == (
        "romm-migrate run --to postgresql://romm@localhost:5432/romm"
    )


def test_with_no_database_it_says_how_to_name_one():
    report = doctor.examine(None, None, "romm-migrate")

    assert not report.ready
    assert report.checks[0].status == "todo"
    assert report.next_step == "romm-migrate help settings"

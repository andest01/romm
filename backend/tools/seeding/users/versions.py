import random
from collections import defaultdict
from collections.abc import Iterable
from datetime import datetime
from typing import Any, Final, NamedTuple

from tools.seeding.chance import Ids
from tools.seeding.users.play import plain_rom_user_row

from models.permission import PermEntity
from utils.sibling_groups import sibling_groups

IDENTITY_COLUMNS: Final = (
    "igdb_id",
    "moby_id",
    "ss_id",
    "launchbox_id",
    "ra_id",
    "hasheous_id",
    "tgdb_id",
    "flashpoint_id",
)
HOUR_MS: Final = 3600_000


class Version(NamedTuple):
    rom_id: int
    platform: str
    name: str
    keys: tuple[tuple[str, int, str], ...]
    missing: bool


class Case(NamedTuple):
    label: str
    rom_id: int
    name: str
    platform: str
    expected: str


class Planted(NamedTuple):
    cases: list[Case]
    hidden_entities: list[dict[str, Any]]


def version_of(row: dict[str, Any], platform: str) -> Version:
    keys = tuple(
        (column, row["platform_id"], str(row[column]))
        for column in IDENTITY_COLUMNS
        if row[column] is not None
    )
    return Version(row["id"], platform, row["name"], keys, row["missing_from_fs"])


def _playtime(sessions: Iterable[dict[str, Any]]) -> str:
    minutes = sum(session["duration_ms"] for session in sessions) // 60_000
    return f"{minutes // 60}h {minutes % 60:02}m"


class _Planter:
    def __init__(
        self,
        rng: random.Random,
        ids: Ids,
        versions: list[Version],
        sessions: list[dict[str, Any]],
        user_id: int,
        rom_users: list[dict[str, Any]],
        now: datetime,
    ) -> None:
        self.rng, self.ids, self.user_id, self.now = rng, ids, user_id, now
        self.rom_users = rom_users
        self.sessions = sessions
        self.unused = list(sessions)
        self.reserved: set[int] = set()
        self.cases: list[Case] = []
        self.hidden_entities: list[dict[str, Any]] = []

        by_id = {version.rom_id: version for version in versions}
        roots = sibling_groups(
            (version.rom_id, key) for version in versions for key in version.keys
        )
        grouped: defaultdict[int, list[Version]] = defaultdict(list)
        for rom_id, root in sorted(roots.items()):
            grouped[root].append(by_id[rom_id])
        self.groups = [
            group
            for _, group in sorted(grouped.items())
            if len({version.name for version in group}) == 1
            and not any(version.missing for version in group)
        ]
        rng.shuffle(self.groups)
        self.singles = [
            version
            for version in versions
            if version.rom_id not in roots and not version.missing
        ]
        rng.shuffle(self.singles)

    def plant(self) -> Planted:
        if len(self.singles) < 2:
            return Planted([], [])
        self._order_changes()
        self._sum_is_not_max()
        self._shown_is_unplayed()
        self._user_hidden()
        self._blocked()
        self._move_strays()
        return Planted(self.cases, self.hidden_entities)

    def _group(self, size: int) -> list[Version] | None:
        for index, group in enumerate(self.groups):
            if len(group) >= size:
                return self.groups.pop(index)
        return None

    def _sessions(self, count: int) -> list[dict[str, Any]] | None:
        if len(self.unused) < count:
            return None
        long = [s for s in self.unused if s["duration_ms"] >= HOUR_MS]
        picked = self.rng.sample(long if len(long) >= count else self.unused, count)
        for session in picked:
            self.unused.remove(session)
        return picked

    def _nearest(self, duration_ms: int) -> dict[str, Any]:
        session = min(self.unused, key=lambda s: abs(s["duration_ms"] - duration_ms))
        self.unused.remove(session)
        return session

    def _show(self, group: list[Version]) -> Version:
        shown = self.rng.choice(group)
        self._row(shown.rom_id)["is_main_sibling"] = True
        self.reserved.update(version.rom_id for version in group)
        return shown

    def _row(self, rom_id: int) -> dict[str, Any]:
        for existing in self.rom_users:
            if (existing["user_id"], existing["rom_id"]) == (self.user_id, rom_id):
                return existing
        row = plain_rom_user_row(self.ids, rom_id, self.user_id, self.now)
        self.rom_users.append(row)
        return row

    def _case(self, label: str, shown: Version, expected: str) -> None:
        self.cases.append(
            Case(label, shown.rom_id, shown.name, shown.platform, expected)
        )

    def _order_changes(self) -> None:
        if len(self.unused) < 3:
            return
        group = self._group(2)
        if group is None:
            return
        first, second = self._nearest(2 * HOUR_MS), self._nearest(2 * HOUR_MS)
        single_session = self._nearest(3 * HOUR_MS)
        durations = first["duration_ms"], second["duration_ms"]
        if not max(durations) < single_session["duration_ms"] < sum(durations):
            self.unused += [first, second, single_session]
            return
        shown = self._show(group)
        other = next(v for v in group if v != shown)
        first["rom_id"], second["rom_id"] = shown.rom_id, other.rom_id
        single = self.singles.pop()
        single_session["rom_id"] = single.rom_id
        self.reserved.add(single.rom_id)
        self._case(
            "sum changes order",
            shown,
            f"{_playtime([first, second])}, above {single.name} "
            f"[rom {single.rom_id}] at {_playtime([single_session])}",
        )

    def _sum_is_not_max(self) -> None:
        group = self._group(3) or self._group(2)
        if group is None:
            return
        picked = self._sessions(min(len(group), 3))
        if picked is None:
            return
        shown = self._show(group)
        ordered = [shown, *(v for v in group if v != shown)]
        for session, version in zip(picked, ordered, strict=False):
            session["rom_id"] = version.rom_id
        self._case("sum not max", shown, _playtime(picked))

    def _shown_is_unplayed(self) -> None:
        group = self._group(2)
        picked = self._sessions(1) if group else None
        if group is None or picked is None:
            return
        shown = self._show(group)
        picked[0]["rom_id"] = next(v for v in group if v != shown).rom_id
        self._case("shown unplayed", shown, _playtime(picked))

    def _user_hidden(self) -> None:
        group = self._group(2)
        picked = self._sessions(2) if group else None
        if group is None or picked is None:
            return
        shown = self._show(group)
        hidden = next(v for v in group if v != shown)
        picked[0]["rom_id"], picked[1]["rom_id"] = shown.rom_id, hidden.rom_id
        self._row(hidden.rom_id)["hidden"] = True
        self._case("user hidden", shown, _playtime(picked))

    def _blocked(self) -> None:
        group = self._group(2)
        picked = self._sessions(2) if group else None
        if group is None or picked is None:
            return
        shown = self._show(group)
        blocked = next(v for v in group if v != shown)
        picked[0]["rom_id"], picked[1]["rom_id"] = shown.rom_id, blocked.rom_id
        self.hidden_entities.append(
            {
                "entity": PermEntity.ROMS,
                "entity_id": blocked.rom_id,
                "user_id": self.user_id,
                "group_id": None,
            }
        )
        self._case(
            "blocked",
            shown,
            f"{_playtime(picked[:1])}, rom {blocked.rom_id} not listed",
        )

    def _move_strays(self) -> None:
        free = [v.rom_id for v in self.singles if v.rom_id not in self.reserved]
        if not free:
            return
        for session in self.unused:
            if session["rom_id"] in self.reserved:
                session["rom_id"] = self.rng.choice(free)


def plant_versions(
    rng: random.Random,
    ids: Ids,
    versions: list[Version],
    sessions: list[dict[str, Any]],
    user_id: int,
    rom_users: list[dict[str, Any]],
    now: datetime,
) -> Planted:
    """Move one user's sessions so each grouped-playtime case is on screen."""
    return _Planter(rng, ids, versions, sessions, user_id, rom_users, now).plant()

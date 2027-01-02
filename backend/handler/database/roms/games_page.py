"""Reads the gallery from `games`: count and sort games, then pick each one's version."""

from collections.abc import Collection
from dataclasses import dataclass
from typing import Any

from sqlalchemy import Integer, Select, and_, cast, false, func, select
from sqlalchemy.orm import Session, aliased
from sqlalchemy.sql.elements import ColumnElement

from handler.auth.rom_visibility import RomVisibilityFilter
from handler.database.roms.version_order import region_rank, representative_order
from models.rom import Game, RomFacets, RomUser
from utils.sql_dialect import DialectCase


@dataclass(frozen=True)
class GamesPage:
    """One window of the gallery, as the ROM that stands for each game."""

    rom_ids: list[int]
    total: int
    letters: list[tuple[str, int]]


@dataclass(frozen=True)
class GamesQuery:
    """Which games one user sees, on `platform_ids` or everywhere, sorted by name."""

    user_id: int
    visibility: RomVisibilityFilter
    platform_ids: Collection[int] = ()
    descending: bool = False

    def page(
        self, session: Session, *, limit: int, offset: int, with_index: bool
    ) -> GamesPage:
        """Read one window, looking up versions for its games only.

        Args:
            with_index: also count the games and find where each letter starts.
        """
        game_ids = session.scalars(
            self._games(Game.id).order_by(*self._order()).limit(limit).offset(offset)
        ).all()
        rom_of = self._first_versions(session, RomFacets.game_id.in_(game_ids))
        letters, total = self._index(session) if with_index else ([], 0)
        return GamesPage(
            rom_ids=[rom_of[id] for id in game_ids if id in rom_of],
            total=total,
            letters=letters,
        )

    def every_rom_id(self, session: Session) -> list[int]:
        """The ROM that stands for each game, for the whole gallery in order."""
        rom_of = {
            game_id: rom_id
            for game_id, rom_id in session.execute(
                select(RomFacets.game_id, RomFacets.rom_id).where(*self._shown())
            ).all()
        }
        # Most games have one version, and ordering those too is the slow part.
        several = (
            select(RomFacets.game_id)
            .group_by(RomFacets.game_id)
            .having(func.count() > 1)
        )
        rom_of |= self._first_versions(session, RomFacets.game_id.in_(several))
        game_ids = session.scalars(self._games(Game.id).order_by(*self._order())).all()
        return [rom_of[id] for id in game_ids if id in rom_of]

    def _index(self, session: Session) -> tuple[list[tuple[str, int]], int]:
        """Each first letter with the position where it begins, and the games in all."""
        letter = func.substring(Game.name_sort_key, 1, 1)
        # MariaDB sorts "é" with "e", so they share a weight and a group there.
        weight = DialectCase(postgresql=letter, mysql=func.weight_string(letter))
        groups = (
            self._games(
                func.min(letter).label("letter"),
                func.count().label("games"),
                func.min(Game.name_sort_key).label("first"),
                func.max(Game.name_sort_key).label("last"),
            )
            .group_by(weight)
            .subquery()
        )
        reached = func.max(groups.c.last).over(order_by=groups.c.first, rows=(None, -1))
        starts: list[tuple[str, int]] = []
        runs: list[tuple[str, int]] = []
        # Names of two letters can interleave ("ea", "éa", "eb"), and then they are
        # one run that the lowest letter labels.
        for letter_, games, interleaved in session.execute(
            select(
                groups.c.letter,
                groups.c.games,
                func.coalesce(reached >= groups.c.first, false()),
            ).order_by(groups.c.first)
        ).all():
            if interleaved:
                label, counted = runs.pop()
                runs.append((min(label, letter_), counted + games))
            else:
                runs.append((letter_, games))
        total = 0
        for label, games in reversed(runs) if self.descending else runs:
            if label:
                starts.append((label, total))
            total += games
        return starts, total

    def _order(self) -> list[ColumnElement[Any]]:
        columns = (Game.name_sort_key, Game.id)
        return [c.desc() if self.descending else c.asc() for c in columns]

    def _games(self, *columns: Any) -> Select[*tuple[Any, ...]]:
        """Select from the games with at least one version this user sees."""
        query = select(*columns).select_from(Game)
        if self.platform_ids:
            query = query.where(Game.platform_id.in_(self.platform_ids))
        if self.visibility.hidden_platform_ids:
            query = query.where(
                Game.platform_id.not_in(self.visibility.hidden_platform_ids)
            )
        if self.visibility.hidden_rom_ids or self.visibility.has_age_rule:
            return query.where(
                Game.id.in_(select(RomFacets.game_id).where(*self._shown()))
            )
        # Few ROMs are hidden by hand, so leaving out the games with none left beats
        # looking up the versions of every game.
        every = aliased(RomFacets)
        return query.where(
            Game.id.not_in(
                select(RomFacets.game_id)
                .where(RomFacets.rom_id.in_(self._hidden_by_user()))
                .group_by(RomFacets.game_id)
                .having(
                    func.count()
                    == select(func.count())
                    .where(every.game_id == RomFacets.game_id)
                    .scalar_subquery()
                )
            )
        )

    def _first_versions(
        self, session: Session, chosen: ColumnElement[bool]
    ) -> dict[int, int]:
        """The visible version that stands for each of the `chosen` games."""
        place = func.row_number().over(
            partition_by=RomFacets.game_id,
            order_by=representative_order(
                is_main_sibling=RomUser.is_main_sibling,
                prerelease_rank=cast(RomFacets.prerelease, Integer),
                region_rank=region_rank(RomFacets.primary_region),
                fs_name_no_ext=RomFacets.version_name,
                rom_id=RomFacets.rom_id,
            ),
        )
        versions = (
            select(RomFacets.game_id, RomFacets.rom_id, place.label("place"))
            .outerjoin(
                RomUser,
                and_(
                    RomUser.rom_id == RomFacets.rom_id, RomUser.user_id == self.user_id
                ),
            )
            .where(chosen, *self._shown())
            .subquery()
        )
        return {
            game_id: rom_id
            for game_id, rom_id in session.execute(
                select(versions.c.game_id, versions.c.rom_id).where(
                    versions.c.place == 1
                )
            ).all()
        }

    def _shown(self) -> list[ColumnElement[bool]]:
        return [
            *self.visibility.facets_clauses(),
            RomFacets.rom_id.not_in(self._hidden_by_user()),
        ]

    def _hidden_by_user(self) -> Select[int]:
        return select(RomUser.rom_id).where(
            RomUser.user_id == self.user_id, RomUser.hidden.is_(True)
        )

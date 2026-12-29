import time
from collections.abc import Callable

from logger.logger import log

LOG_EXTRA = {"module_name": "migrate"}
INTERVAL_SECONDS = 2.0


def info(message: str) -> None:
    log.info(message, extra=LOG_EXTRA)


def warn(message: str) -> None:
    log.warning(message, extra=LOG_EXTRA)


def error(message: str) -> None:
    log.error(message, extra=LOG_EXTRA)


class Progress:
    def __init__(
        self,
        step: str,
        rows_by_table: dict[str, int],
        emit: Callable[[str], None] = info,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.step = step
        self.rows_by_table = rows_by_table
        self.done = 0
        self.table = ""
        self.table_done = 0
        self.emit = emit
        self.clock = clock
        self.started = self.last = self.previous = self.table_started = clock()

    def advance(self, table: str, rows: int) -> None:
        now = self.clock()
        if table != self.table:
            self.table, self.table_done, self.table_started = table, 0, self.previous
        self.previous = now
        self.done += rows
        self.table_done += rows
        if now - self.last < INTERVAL_SECONDS:
            return
        self.last = now
        of_table = self.rows_by_table[table]
        rate = self.table_done / max(now - self.table_started, 0.001)
        left = max(of_table - self.table_done, 0) / max(rate, 0.001)
        self.emit(
            f"{self.step}  {table}  {self.table_done:,} of {of_table:,} rows  "
            f"{rate:,.0f} rows/s  about {left:,.0f} s left for this table"
        )

    @property
    def seconds(self) -> float:
        return self.clock() - self.started

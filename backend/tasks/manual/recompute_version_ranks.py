from handler.database import db_rom_handler
from logger.logger import log
from tasks.registry import RECOMPUTE_VERSION_RANKS_SPEC
from tasks.tasks import Task


class RecomputeVersionRanksTask(Task):
    def __init__(self) -> None:
        super().__init__(RECOMPUTE_VERSION_RANKS_SPEC)

    async def run(self) -> dict[str, int]:
        replaced = db_rom_handler.rebuild_sibling_groups()
        if replaced:
            db_rom_handler.invalidate_filter_values_cache()
        log.info(f"{self.spec.title} complete: replaced={replaced}")
        return {"version_ranks_replaced": replaced}


recompute_version_ranks_task = RecomputeVersionRanksTask()

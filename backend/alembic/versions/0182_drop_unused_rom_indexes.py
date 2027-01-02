"""Drop the roms indexes no query reads

Revision ID: 0182_drop_unused_rom_indexes
Revises: 0181_demoscene_identity_keys
Create Date: 2027-01-02 00:00:00.000000

"""

from alembic import op

from utils.database import is_postgresql

revision = "0182_drop_unused_rom_indexes"
down_revision = "0181_demoscene_identity_keys"
branch_labels = None
depends_on = None

TABLE = "roms"
PROVIDER_ID_INDEXES = (
    ("idx_roms_sgdb_id", "sgdb_id"),
    ("idx_roms_arcadedb_id", "arcadedb_id"),
    ("idx_roms_ifdb_id", "ifdb_id"),
    ("idx_roms_gamelist_id", "gamelist_id"),
    ("idx_roms_libretro_id", "libretro_id"),
)
POSTGRESQL_TRIGRAM_INDEXES = (
    ("idx_roms_name_trgm", "name"),
    ("idx_roms_fs_name_trgm", "fs_name"),
)


def upgrade() -> None:
    for name, _column in PROVIDER_ID_INDEXES:
        op.drop_index(name, table_name=TABLE, if_exists=True)
    if is_postgresql(op.get_bind()):
        for name, _column in POSTGRESQL_TRIGRAM_INDEXES:
            op.drop_index(name, table_name=TABLE, if_exists=True)


def downgrade() -> None:
    for name, column in PROVIDER_ID_INDEXES:
        op.create_index(name, TABLE, [column], if_not_exists=True)
    if is_postgresql(op.get_bind()):
        for name, column in POSTGRESQL_TRIGRAM_INDEXES:
            op.create_index(
                name,
                TABLE,
                [column],
                postgresql_using="gin",
                postgresql_ops={column: "gin_trgm_ops"},
                if_not_exists=True,
            )

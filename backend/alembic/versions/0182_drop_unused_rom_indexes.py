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
SGDB_INDEX = "idx_roms_sgdb_id"
POSTGRESQL_TRIGRAM_INDEXES = (
    ("idx_roms_name_trgm", "name"),
    ("idx_roms_fs_name_trgm", "fs_name"),
)


def upgrade() -> None:
    op.drop_index(SGDB_INDEX, table_name=TABLE, if_exists=True)
    if is_postgresql(op.get_bind()):
        for name, _column in POSTGRESQL_TRIGRAM_INDEXES:
            op.drop_index(name, table_name=TABLE, if_exists=True)


def downgrade() -> None:
    op.create_index(SGDB_INDEX, TABLE, ["sgdb_id"], if_not_exists=True)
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

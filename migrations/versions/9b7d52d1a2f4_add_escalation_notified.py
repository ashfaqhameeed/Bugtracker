"""Add escalation notified flag

Revision ID: 9b7d52d1a2f4
Revises: 3fff944dc58c
Create Date: 2026-02-15 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '9b7d52d1a2f4'
down_revision = '3fff944dc58c'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('bugs', sa.Column('escalation_notified', sa.Boolean(), nullable=True))


def downgrade():
    op.drop_column('bugs', 'escalation_notified')

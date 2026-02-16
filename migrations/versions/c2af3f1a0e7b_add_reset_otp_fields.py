"""Add reset OTP fields

Revision ID: c2af3f1a0e7b
Revises: b7e2c1b79baf
Create Date: 2026-02-16 09:30:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'c2af3f1a0e7b'
down_revision = 'b7e2c1b79baf'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('users', sa.Column('reset_otp_code', sa.String(length=6), nullable=True))
    op.add_column('users', sa.Column('reset_otp_expires_at', sa.DateTime(), nullable=True))


def downgrade():
    op.drop_column('users', 'reset_otp_expires_at')
    op.drop_column('users', 'reset_otp_code')

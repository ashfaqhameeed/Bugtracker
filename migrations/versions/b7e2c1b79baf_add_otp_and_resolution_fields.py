"""Add OTP and resolution fields

Revision ID: b7e2c1b79baf
Revises: 9b7d52d1a2f4
Create Date: 2026-02-16 09:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b7e2c1b79baf'
down_revision = '9b7d52d1a2f4'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('users', sa.Column('is_active', sa.Boolean(), nullable=True))
    op.add_column('users', sa.Column('otp_code', sa.String(length=6), nullable=True))
    op.add_column('users', sa.Column('otp_expires_at', sa.DateTime(), nullable=True))
    op.add_column('bugs', sa.Column('resolved_at', sa.DateTime(), nullable=True))

    op.execute('UPDATE users SET is_active = TRUE')


def downgrade():
    op.drop_column('bugs', 'resolved_at')
    op.drop_column('users', 'otp_expires_at')
    op.drop_column('users', 'otp_code')
    op.drop_column('users', 'is_active')

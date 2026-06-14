"""initial schema

Revision ID: 001
Revises: 
Create Date: 2025-01-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '001'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True,
                   server_default=sa.text('gen_random_uuid()')),
        sa.Column('email', sa.String(255), unique=True, nullable=False),
        sa.Column('hashed_pw', sa.Text, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=True)

    # Trades table
    op.create_table(
        'trades',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True,
                   server_default=sa.text('gen_random_uuid()')),
        sa.Column('user_id', postgresql.UUID(as_uuid=True),
                   sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('ticker', sa.String(20), nullable=False),
        sa.Column('trade_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('trade_type', sa.String(30), nullable=False),
        sa.Column('asset_type', sa.String(20), nullable=False),
        sa.Column('quantity', sa.Numeric(18, 6), nullable=False),
        sa.Column('entry_price', sa.Numeric(18, 6), nullable=False),
        sa.Column('exit_price', sa.Numeric(18, 6), nullable=True),
        sa.Column('strike_price', sa.Numeric(18, 6), nullable=True),
        sa.Column('expiry_date', sa.Date, nullable=True),
        sa.Column('premium_collected', sa.Numeric(18, 6), server_default='0'),
        sa.Column('fees', sa.Numeric(18, 6), server_default='0'),
        sa.Column('status', sa.String(10), server_default="'OPEN'"),
        sa.Column('strategy', sa.String(100), nullable=True),
        sa.Column('notes', sa.Text, nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('idx_trades_user_ticker', 'trades', ['user_id', 'ticker'])
    op.create_index('idx_trades_user_date', 'trades', ['user_id', sa.text('trade_date DESC')])
    op.create_index('idx_trades_status', 'trades', ['status'])

    # Positions table
    op.create_table(
        'positions',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True,
                   server_default=sa.text('gen_random_uuid()')),
        sa.Column('user_id', postgresql.UUID(as_uuid=True),
                   sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('ticker', sa.String(20), nullable=False),
        sa.Column('asset_type', sa.String(20), nullable=False),
        sa.Column('total_quantity', sa.Numeric(18, 6), server_default='0'),
        sa.Column('avg_entry_price', sa.Numeric(18, 6), server_default='0'),
        sa.Column('total_premium_collected', sa.Numeric(18, 6), server_default='0'),
        sa.Column('realized_pnl', sa.Numeric(18, 6), server_default='0'),
        sa.Column('unrealized_pnl', sa.Numeric(18, 6), server_default='0'),
        sa.Column('net_pnl', sa.Numeric(18, 6), server_default='0'),
        sa.Column('last_updated', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.UniqueConstraint('user_id', 'ticker', 'asset_type', name='uq_position_user_ticker_asset'),
    )
    op.create_index('idx_positions_user', 'positions', ['user_id'])

    # PnL Snapshots table
    op.create_table(
        'pnl_snapshots',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True,
                   server_default=sa.text('gen_random_uuid()')),
        sa.Column('user_id', postgresql.UUID(as_uuid=True),
                   sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('snapshot_date', sa.Date, nullable=False),
        sa.Column('realized_pnl', sa.Numeric(18, 6), server_default='0'),
        sa.Column('unrealized_pnl', sa.Numeric(18, 6), server_default='0'),
        sa.Column('net_pnl', sa.Numeric(18, 6), server_default='0'),
        sa.Column('total_premium', sa.Numeric(18, 6), server_default='0'),
        sa.UniqueConstraint('user_id', 'snapshot_date', name='uq_snapshot_user_date'),
    )

    # Price Cache table
    op.create_table(
        'price_cache',
        sa.Column('ticker', sa.String(20), primary_key=True),
        sa.Column('price', sa.Numeric(18, 6), nullable=False),
        sa.Column('fetched_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )


def downgrade() -> None:
    op.drop_table('price_cache')
    op.drop_table('pnl_snapshots')
    op.drop_table('positions')
    op.drop_table('trades')
    op.drop_table('users')

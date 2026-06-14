"""
Position recalculation service.

Recalculates the positions table after trade mutations using P&L engine logic.
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pandas as pd
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.trade import Trade
from app.models.position import Position
from app.services.pnl_engine import compute_position_summary
from app.services.price_service import get_live_price


async def recalculate_positions(db: AsyncSession, user_id: uuid.UUID) -> None:
    """
    Recalculate all positions for a user by replaying their trade ledger.

    1. Fetch all trades for the user.
    2. Group by (ticker, asset_type).
    3. Compute position summary for each group.
    4. Upsert into the positions table.
    """
    # Fetch all trades
    result = await db.execute(
        select(Trade)
        .where(Trade.user_id == user_id)
        .order_by(Trade.trade_date.asc())
    )
    trades = result.scalars().all()

    if not trades:
        # Delete all positions if no trades
        await db.execute(delete(Position).where(Position.user_id == user_id))
        return

    # Build a DataFrame from trades
    trades_data = []
    for t in trades:
        trades_data.append({
            "ticker": t.ticker,
            "asset_type": t.asset_type,
            "trade_type": t.trade_type,
            "trade_date": t.trade_date,
            "quantity": float(t.quantity),
            "entry_price": float(t.entry_price),
            "exit_price": float(t.exit_price) if t.exit_price is not None else None,
            "premium_collected": float(t.premium_collected),
            "fees": float(t.fees),
            "status": t.status,
        })

    df = pd.DataFrame(trades_data)

    # Group by ticker + asset_type
    grouped = df.groupby(["ticker", "asset_type"])

    # Delete existing positions for this user
    await db.execute(delete(Position).where(Position.user_id == user_id))

    for (ticker, asset_type), group_df in grouped:
        # Try to get current price for unrealized P&L
        current_price = None
        try:
            current_price = await get_live_price(ticker)
        except Exception:
            pass

        summary = compute_position_summary(group_df, current_price)

        position = Position(
            user_id=user_id,
            ticker=ticker,
            asset_type=asset_type,
            total_quantity=summary["total_quantity"],
            avg_entry_price=summary["avg_entry_price"],
            total_premium_collected=summary["total_premium_collected"],
            realized_pnl=summary["realized_pnl"],
            unrealized_pnl=summary["unrealized_pnl"],
            net_pnl=summary["net_pnl"],
            last_updated=datetime.now(timezone.utc),
        )
        db.add(position)


async def validate_sell_quantity(
    db: AsyncSession,
    user_id: uuid.UUID,
    ticker: str,
    asset_type: str,
    sell_quantity: Decimal,
) -> bool:
    """
    Validate that the user has enough open quantity to sell.
    Returns True if valid, False if insufficient.
    """
    result = await db.execute(
        select(Position).where(
            Position.user_id == user_id,
            Position.ticker == ticker.upper(),
            Position.asset_type == asset_type,
        )
    )
    position = result.scalar_one_or_none()

    if position is None:
        return False

    return position.total_quantity >= sell_quantity

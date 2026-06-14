"""
Trades router: CRUD + close trade endpoint.
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, Query, BackgroundTasks
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.models.trade import Trade
from app.schemas.trade import (
    TradeCreate, TradeUpdate, CloseTrade,
    TradeResponse, TradeListResponse,
    TradeType, TradeStatus,
)
from app.core.auth import get_current_user
from app.core.exceptions import NotFoundError, BadRequestError
from app.services.position_service import recalculate_positions, validate_sell_quantity

router = APIRouter(prefix="/trades", tags=["trades"])


@router.get("", response_model=TradeListResponse)
async def list_trades(
    ticker: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    asset_type: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None, alias="from"),
    to_date: Optional[datetime] = Query(None, alias="to"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """List all trades with optional filters and pagination."""
    query = select(Trade).where(Trade.user_id == user.id)

    if ticker:
        query = query.where(Trade.ticker == ticker.upper())
    if status:
        query = query.where(Trade.status == status)
    if asset_type:
        query = query.where(Trade.asset_type == asset_type)
    if from_date:
        query = query.where(Trade.trade_date >= from_date)
    if to_date:
        query = query.where(Trade.trade_date <= to_date)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Paginate
    query = query.order_by(Trade.trade_date.desc()).offset((page - 1) * limit).limit(limit)
    result = await db.execute(query)
    trades = result.scalars().all()

    return TradeListResponse(
        trades=[TradeResponse.model_validate(t) for t in trades],
        total=total,
        page=page,
        limit=limit,
    )


@router.post("", response_model=TradeResponse, status_code=201)
async def create_trade(
    body: TradeCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Create a new trade entry."""
    # Validate sell quantity
    sell_types = [TradeType.SELL.value, TradeType.SELL_TO_CLOSE.value]
    if body.trade_type.value in sell_types:
        has_qty = await validate_sell_quantity(
            db, user.id, body.ticker, body.asset_type.value, body.quantity
        )
        if not has_qty:
            raise BadRequestError("Cannot sell more shares than current open position")

    trade = Trade(
        user_id=user.id,
        ticker=body.ticker,
        trade_date=body.trade_date,
        trade_type=body.trade_type.value,
        asset_type=body.asset_type.value,
        quantity=body.quantity,
        entry_price=body.entry_price,
        exit_price=body.exit_price,
        strike_price=body.strike_price,
        expiry_date=body.expiry_date,
        premium_collected=body.premium_collected,
        fees=body.fees,
        status=body.status.value,
        strategy=body.strategy,
        notes=body.notes,
    )
    db.add(trade)
    await db.flush()

    # Recalculate positions in background
    background_tasks.add_task(_recalc_positions, db, user.id)

    return TradeResponse.model_validate(trade)


@router.put("/{trade_id}", response_model=TradeResponse)
async def update_trade(
    trade_id: uuid.UUID,
    body: TradeUpdate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Update an existing trade."""
    result = await db.execute(
        select(Trade).where(Trade.id == trade_id, Trade.user_id == user.id)
    )
    trade = result.scalar_one_or_none()
    if not trade:
        raise NotFoundError("Trade not found")

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if hasattr(value, "value"):  # Enum
            setattr(trade, field, value.value)
        else:
            setattr(trade, field, value)

    trade.updated_at = datetime.now(timezone.utc)
    await db.flush()

    background_tasks.add_task(_recalc_positions, db, user.id)

    return TradeResponse.model_validate(trade)


@router.delete("/{trade_id}", status_code=204)
async def delete_trade(
    trade_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Delete a trade."""
    result = await db.execute(
        select(Trade).where(Trade.id == trade_id, Trade.user_id == user.id)
    )
    trade = result.scalar_one_or_none()
    if not trade:
        raise NotFoundError("Trade not found")

    await db.delete(trade)
    await db.flush()

    background_tasks.add_task(_recalc_positions, db, user.id)


@router.post("/{trade_id}/close", response_model=TradeResponse)
async def close_trade(
    trade_id: uuid.UUID,
    body: CloseTrade,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Close a trade with an exit price."""
    result = await db.execute(
        select(Trade).where(Trade.id == trade_id, Trade.user_id == user.id)
    )
    trade = result.scalar_one_or_none()
    if not trade:
        raise NotFoundError("Trade not found")

    if trade.status != TradeStatus.OPEN.value:
        raise BadRequestError("Trade is already closed")

    trade.exit_price = body.exit_price
    trade.fees = trade.fees + body.fees
    trade.status = TradeStatus.CLOSED.value
    trade.updated_at = datetime.now(timezone.utc)
    if body.notes:
        trade.notes = body.notes

    await db.flush()

    background_tasks.add_task(_recalc_positions, db, user.id)

    return TradeResponse.model_validate(trade)


async def _recalc_positions(db: AsyncSession, user_id: uuid.UUID):
    """Wrapper for background task position recalculation."""
    try:
        await recalculate_positions(db, user_id)
        await db.commit()
    except Exception:
        await db.rollback()

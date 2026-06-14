"""
Positions router: list and detail endpoints.
"""

from typing import Optional
from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.models.position import Position
from app.schemas.position import PositionResponse, PositionListResponse
from app.core.auth import get_current_user
from app.core.exceptions import NotFoundError
from app.services.price_service import get_live_price

router = APIRouter(prefix="/positions", tags=["positions"])


@router.get("", response_model=PositionListResponse)
async def list_positions(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """List all open positions for the current user."""
    result = await db.execute(
        select(Position)
        .where(Position.user_id == user.id)
        .order_by(Position.ticker.asc())
    )
    positions = result.scalars().all()

    position_responses = []
    total_realized = Decimal("0")
    total_unrealized = Decimal("0")
    total_net = Decimal("0")

    for p in positions:
        # Optionally fetch live price
        current_price = None
        try:
            current_price = await get_live_price(p.ticker)
        except Exception:
            pass

        resp = PositionResponse.model_validate(p)
        resp.current_price = current_price
        position_responses.append(resp)

        total_realized += p.realized_pnl
        total_unrealized += p.unrealized_pnl
        total_net += p.net_pnl

    return PositionListResponse(
        positions=position_responses,
        total_realized=total_realized,
        total_unrealized=total_unrealized,
        total_net=total_net,
    )


@router.get("/{ticker}", response_model=PositionResponse)
async def get_position(
    ticker: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get position details for a specific ticker."""
    result = await db.execute(
        select(Position).where(
            Position.user_id == user.id,
            Position.ticker == ticker.upper(),
        )
    )
    position = result.scalar_one_or_none()
    if not position:
        raise NotFoundError(f"No position found for {ticker}")

    current_price = None
    try:
        current_price = await get_live_price(ticker.upper())
    except Exception:
        pass

    resp = PositionResponse.model_validate(position)
    resp.current_price = current_price
    return resp

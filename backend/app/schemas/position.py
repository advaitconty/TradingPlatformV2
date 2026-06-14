"""
Position request/response schemas.
"""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel


class PositionResponse(BaseModel):
    """Schema for position API response."""
    id: uuid.UUID
    user_id: uuid.UUID
    ticker: str
    asset_type: str
    total_quantity: Decimal
    avg_entry_price: Decimal
    total_premium_collected: Decimal
    realized_pnl: Decimal
    unrealized_pnl: Decimal
    net_pnl: Decimal
    last_updated: datetime
    current_price: Optional[Decimal] = None

    model_config = {"from_attributes": True}


class PositionListResponse(BaseModel):
    """List of positions response."""
    positions: list[PositionResponse]
    total_realized: Decimal
    total_unrealized: Decimal
    total_net: Decimal

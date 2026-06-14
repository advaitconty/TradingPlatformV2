"""
Trade request/response schemas.
"""

import uuid
from datetime import datetime, date
from decimal import Decimal
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class TradeType(str, Enum):
    BUY = "BUY"
    SELL = "SELL"
    SELL_TO_OPEN = "SELL_TO_OPEN"
    BUY_TO_CLOSE = "BUY_TO_CLOSE"
    BUY_TO_OPEN = "BUY_TO_OPEN"
    SELL_TO_CLOSE = "SELL_TO_CLOSE"


class AssetType(str, Enum):
    STOCK = "STOCK"
    CALL = "CALL"
    PUT = "PUT"
    FUTURE = "FUTURE"
    ETF = "ETF"


class TradeStatus(str, Enum):
    OPEN = "OPEN"
    CLOSED = "CLOSED"
    EXPIRED = "EXPIRED"
    EXERCISED = "EXERCISED"


class TradeCreate(BaseModel):
    """Schema for creating a new trade."""
    ticker: str = Field(..., min_length=1, max_length=20)
    trade_date: datetime
    trade_type: TradeType
    asset_type: AssetType
    quantity: Decimal = Field(..., gt=0)
    entry_price: Decimal = Field(..., ge=0)
    exit_price: Optional[Decimal] = None
    strike_price: Optional[Decimal] = None
    expiry_date: Optional[date] = None
    premium_collected: Decimal = Field(default=Decimal("0"), ge=0)
    fees: Decimal = Field(default=Decimal("0"), ge=0)
    status: TradeStatus = TradeStatus.OPEN
    strategy: Optional[str] = None
    notes: Optional[str] = None

    @field_validator("ticker")
    @classmethod
    def uppercase_ticker(cls, v: str) -> str:
        return v.upper().strip()

    @field_validator("premium_collected")
    @classmethod
    def validate_premium_for_sell_to_open(cls, v: Decimal, info) -> Decimal:
        trade_type = info.data.get("trade_type")
        if trade_type == TradeType.SELL_TO_OPEN and v <= 0:
            raise ValueError("Premium collected must be > 0 for SELL_TO_OPEN trades")
        return v


class TradeUpdate(BaseModel):
    """Schema for updating an existing trade."""
    ticker: Optional[str] = None
    trade_date: Optional[datetime] = None
    trade_type: Optional[TradeType] = None
    asset_type: Optional[AssetType] = None
    quantity: Optional[Decimal] = Field(default=None, gt=0)
    entry_price: Optional[Decimal] = Field(default=None, ge=0)
    exit_price: Optional[Decimal] = None
    strike_price: Optional[Decimal] = None
    expiry_date: Optional[date] = None
    premium_collected: Optional[Decimal] = Field(default=None, ge=0)
    fees: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[TradeStatus] = None
    strategy: Optional[str] = None
    notes: Optional[str] = None

    @field_validator("ticker")
    @classmethod
    def uppercase_ticker(cls, v: Optional[str]) -> Optional[str]:
        return v.upper().strip() if v else v


class CloseTrade(BaseModel):
    """Schema for closing a trade."""
    exit_price: Decimal = Field(..., ge=0)
    fees: Decimal = Field(default=Decimal("0"), ge=0)
    notes: Optional[str] = None


class TradeResponse(BaseModel):
    """Schema for trade API response."""
    id: uuid.UUID
    user_id: uuid.UUID
    ticker: str
    trade_date: datetime
    trade_type: TradeType
    asset_type: AssetType
    quantity: Decimal
    entry_price: Decimal
    exit_price: Optional[Decimal]
    strike_price: Optional[Decimal]
    expiry_date: Optional[date]
    premium_collected: Decimal
    fees: Decimal
    status: TradeStatus
    strategy: Optional[str]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TradeListResponse(BaseModel):
    """Paginated trade list response."""
    trades: list[TradeResponse]
    total: int
    page: int
    limit: int

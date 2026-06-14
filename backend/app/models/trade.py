"""
Trade ORM model — append-only ledger.
"""

import uuid
from datetime import datetime, date, timezone
from decimal import Decimal

from sqlalchemy import String, DateTime, Date, Numeric, Text, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Trade(Base):
    __tablename__ = "trades"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    trade_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    trade_type: Mapped[str] = mapped_column(String(30), nullable=False)  # BUY | SELL | SELL_TO_OPEN | BUY_TO_CLOSE | BUY_TO_OPEN | SELL_TO_CLOSE
    asset_type: Mapped[str] = mapped_column(String(20), nullable=False)  # STOCK | CALL | PUT | FUTURE | ETF
    quantity: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    entry_price: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    exit_price: Mapped[Decimal | None] = mapped_column(Numeric(18, 6), nullable=True)
    strike_price: Mapped[Decimal | None] = mapped_column(Numeric(18, 6), nullable=True)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    premium_collected: Mapped[Decimal] = mapped_column(Numeric(18, 6), default=Decimal("0"))
    fees: Mapped[Decimal] = mapped_column(Numeric(18, 6), default=Decimal("0"))
    status: Mapped[str] = mapped_column(String(10), default="OPEN")  # OPEN | CLOSED | EXPIRED | EXERCISED
    strategy: Mapped[str | None] = mapped_column(String(100), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relationships
    user = relationship("User", back_populates="trades")

    __table_args__ = (
        Index("idx_trades_user_ticker", "user_id", "ticker"),
        Index("idx_trades_user_date", "user_id", trade_date.desc()),
        Index("idx_trades_status", "status"),
    )

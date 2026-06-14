"""
PnL Snapshot ORM model — daily P&L snapshots for chart history.
"""

import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import Date, Numeric, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class PnlSnapshot(Base):
    __tablename__ = "pnl_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    snapshot_date: Mapped[date] = mapped_column(Date, nullable=False)
    realized_pnl: Mapped[Decimal] = mapped_column(Numeric(18, 6), default=Decimal("0"))
    unrealized_pnl: Mapped[Decimal] = mapped_column(Numeric(18, 6), default=Decimal("0"))
    net_pnl: Mapped[Decimal] = mapped_column(Numeric(18, 6), default=Decimal("0"))
    total_premium: Mapped[Decimal] = mapped_column(Numeric(18, 6), default=Decimal("0"))

    # Relationships
    user = relationship("User", back_populates="pnl_snapshots")

    __table_args__ = (
        UniqueConstraint("user_id", "snapshot_date", name="uq_snapshot_user_date"),
    )

"""
Report & dashboard schemas.
"""

from datetime import date
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel


# ── Dashboard ──────────────────────────────────────────────────

class DashboardSummary(BaseModel):
    """Portfolio KPI summary."""
    total_portfolio_value: Decimal
    total_realized_pnl: Decimal
    total_unrealized_pnl: Decimal
    total_net_pnl: Decimal
    total_premium_collected: Decimal
    total_fees: Decimal
    open_positions: int
    total_trades: int
    win_rate: Decimal
    best_ticker: Optional[str] = None
    worst_ticker: Optional[str] = None


class PnlChartPoint(BaseModel):
    """Single data point for P&L chart."""
    date: date
    realized_pnl: Decimal
    unrealized_pnl: Decimal
    net_pnl: Decimal


class PnlChartResponse(BaseModel):
    """P&L chart data series."""
    data: list[PnlChartPoint]


# ── Reports ────────────────────────────────────────────────────

class MonthlyRow(BaseModel):
    """Single month in monthly P&L report."""
    month: str  # "2024-01"
    realized_pnl: Decimal
    unrealized_pnl: Decimal
    net_pnl: Decimal
    total_trades: int
    premium_collected: Decimal


class MonthlyReport(BaseModel):
    """Monthly P&L summary."""
    rows: list[MonthlyRow]
    year: int


class OptionsIncomeRow(BaseModel):
    """Single month options income."""
    month: str
    premium_collected: Decimal
    premium_paid: Decimal
    net_premium: Decimal
    contracts_sold: int
    contracts_closed: int


class OptionsIncomeReport(BaseModel):
    """Options income report."""
    rows: list[OptionsIncomeRow]
    year: int
    total_net_premium: Decimal


class StrategyRow(BaseModel):
    """Performance by strategy."""
    strategy: str
    total_trades: int
    realized_pnl: Decimal
    win_rate: Decimal
    avg_return: Decimal


class StrategyReport(BaseModel):
    """Strategy performance report."""
    rows: list[StrategyRow]


class TickerRow(BaseModel):
    """Performance by ticker."""
    ticker: str
    asset_type: str
    total_trades: int
    realized_pnl: Decimal
    unrealized_pnl: Decimal
    net_pnl: Decimal
    win_rate: Decimal


class TickerReport(BaseModel):
    """Ticker performance report."""
    rows: list[TickerRow]


class TaxRow(BaseModel):
    """Tax report row — a realized gain/loss entry."""
    ticker: str
    asset_type: str
    trade_date: date
    quantity: Decimal
    entry_price: Decimal
    exit_price: Decimal
    realized_pnl: Decimal
    holding_period: str  # SHORT_TERM | LONG_TERM
    fees: Decimal


class TaxReport(BaseModel):
    """Tax report."""
    rows: list[TaxRow]
    total_short_term: Decimal
    total_long_term: Decimal
    total_fees: Decimal
    fy_start: date
    fy_end: date

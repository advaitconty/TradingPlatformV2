"""
Report generation service.

Monthly P&L, options income, strategy performance, ticker performance, and tax reports.
"""

import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal

import pandas as pd
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.trade import Trade
from app.models.position import Position
from app.models.pnl_snapshot import PnlSnapshot
from app.schemas.trade import TradeType, AssetType, TradeStatus
from app.schemas.report import (
    MonthlyRow, MonthlyReport,
    OptionsIncomeRow, OptionsIncomeReport,
    StrategyRow, StrategyReport,
    TickerRow, TickerReport,
    TaxRow, TaxReport,
    DashboardSummary,
    PnlChartPoint, PnlChartResponse,
)
from app.services.pnl_engine import _single_trade_realized_pnl, calculate_win_rate


async def get_trades_df(db: AsyncSession, user_id: uuid.UUID, year: int = None) -> pd.DataFrame:
    """Fetch all trades for a user into a DataFrame, optionally filtered by year."""
    query = select(Trade).where(Trade.user_id == user_id).order_by(Trade.trade_date.asc())
    result = await db.execute(query)
    trades = result.scalars().all()

    if not trades:
        return pd.DataFrame()

    data = []
    for t in trades:
        data.append({
            "id": str(t.id),
            "ticker": t.ticker,
            "asset_type": t.asset_type,
            "trade_type": t.trade_type,
            "trade_date": t.trade_date,
            "quantity": float(t.quantity),
            "entry_price": float(t.entry_price),
            "exit_price": float(t.exit_price) if t.exit_price else None,
            "premium_collected": float(t.premium_collected),
            "fees": float(t.fees),
            "status": t.status,
            "strategy": t.strategy or "Unclassified",
        })

    df = pd.DataFrame(data)
    df["trade_date"] = pd.to_datetime(df["trade_date"], utc=True)

    if year:
        df = df[df["trade_date"].dt.year == year]

    return df


async def generate_monthly_report(db: AsyncSession, user_id: uuid.UUID, year: int) -> MonthlyReport:
    """Generate monthly P&L summary for a given year."""
    df = await get_trades_df(db, user_id, year)

    if df.empty:
        return MonthlyReport(rows=[], year=year)

    df["month"] = df["trade_date"].dt.strftime("%Y-%m")

    rows = []
    for month, group in df.groupby("month"):
        realized = Decimal("0")
        for _, row in group.iterrows():
            if row["status"] in (TradeStatus.CLOSED.value, TradeStatus.EXPIRED.value, TradeStatus.EXERCISED.value):
                realized += _single_trade_realized_pnl(row)

        premium = Decimal(str(
            group[group["trade_type"] == TradeType.SELL_TO_OPEN.value]["premium_collected"].sum()
        ))

        rows.append(MonthlyRow(
            month=month,
            realized_pnl=realized,
            unrealized_pnl=Decimal("0"),  # Would need live prices
            net_pnl=realized,
            total_trades=len(group),
            premium_collected=premium,
        ))

    return MonthlyReport(rows=rows, year=year)


async def generate_options_income_report(db: AsyncSession, user_id: uuid.UUID, year: int) -> OptionsIncomeReport:
    """Generate options income report for a given year."""
    df = await get_trades_df(db, user_id, year)

    if df.empty:
        return OptionsIncomeReport(rows=[], year=year, total_net_premium=Decimal("0"))

    # Filter to options only
    options_df = df[df["asset_type"].isin([AssetType.CALL.value, AssetType.PUT.value])]
    if options_df.empty:
        return OptionsIncomeReport(rows=[], year=year, total_net_premium=Decimal("0"))

    options_df = options_df.copy()
    options_df["month"] = options_df["trade_date"].dt.strftime("%Y-%m")

    rows = []
    total_net = Decimal("0")

    for month, group in options_df.groupby("month"):
        sold = group[group["trade_type"] == TradeType.SELL_TO_OPEN.value]
        closed = group[group["trade_type"] == TradeType.BUY_TO_CLOSE.value]

        premium_collected = Decimal(str(sold["premium_collected"].sum()))
        premium_paid = Decimal(str(closed["entry_price"].sum() * 100))  # Approximation
        net = premium_collected - premium_paid
        total_net += net

        rows.append(OptionsIncomeRow(
            month=month,
            premium_collected=premium_collected,
            premium_paid=premium_paid,
            net_premium=net,
            contracts_sold=len(sold),
            contracts_closed=len(closed),
        ))

    return OptionsIncomeReport(rows=rows, year=year, total_net_premium=total_net)


async def generate_strategy_report(db: AsyncSession, user_id: uuid.UUID) -> StrategyReport:
    """Generate strategy performance report."""
    df = await get_trades_df(db, user_id)

    if df.empty:
        return StrategyReport(rows=[])

    rows = []
    for strategy, group in df.groupby("strategy"):
        realized = Decimal("0")
        closed_count = 0
        profitable_count = 0

        for _, row in group.iterrows():
            if row["status"] in (TradeStatus.CLOSED.value, TradeStatus.EXPIRED.value, TradeStatus.EXERCISED.value):
                pnl = _single_trade_realized_pnl(row)
                realized += pnl
                closed_count += 1
                if pnl > 0:
                    profitable_count += 1

        win_rate = Decimal(str(round(profitable_count / max(closed_count, 1) * 100, 2)))
        avg_ret = Decimal(str(round(float(realized) / max(len(group), 1), 2)))

        rows.append(StrategyRow(
            strategy=strategy,
            total_trades=len(group),
            realized_pnl=realized,
            win_rate=win_rate,
            avg_return=avg_ret,
        ))

    rows.sort(key=lambda r: r.realized_pnl, reverse=True)
    return StrategyReport(rows=rows)


async def generate_ticker_report(db: AsyncSession, user_id: uuid.UUID, ticker: str = None) -> TickerReport:
    """Generate ticker performance report."""
    df = await get_trades_df(db, user_id)

    if df.empty:
        return TickerReport(rows=[])

    if ticker:
        df = df[df["ticker"] == ticker.upper()]

    rows = []
    for (tkr, asset_type), group in df.groupby(["ticker", "asset_type"]):
        realized = Decimal("0")
        closed_count = 0
        profitable_count = 0

        for _, row in group.iterrows():
            if row["status"] in (TradeStatus.CLOSED.value, TradeStatus.EXPIRED.value, TradeStatus.EXERCISED.value):
                pnl = _single_trade_realized_pnl(row)
                realized += pnl
                closed_count += 1
                if pnl > 0:
                    profitable_count += 1

        win_rate = Decimal(str(round(profitable_count / max(closed_count, 1) * 100, 2)))

        rows.append(TickerRow(
            ticker=tkr,
            asset_type=asset_type,
            total_trades=len(group),
            realized_pnl=realized,
            unrealized_pnl=Decimal("0"),
            net_pnl=realized,
            win_rate=win_rate,
        ))

    rows.sort(key=lambda r: r.net_pnl, reverse=True)
    return TickerReport(rows=rows)


async def generate_tax_report(
    db: AsyncSession, user_id: uuid.UUID, fy_start: date, fy_end: date
) -> TaxReport:
    """Generate tax report with short-term vs long-term classification."""
    df = await get_trades_df(db, user_id)

    if df.empty:
        return TaxReport(
            rows=[], total_short_term=Decimal("0"), total_long_term=Decimal("0"),
            total_fees=Decimal("0"), fy_start=fy_start, fy_end=fy_end
        )

    # Filter to closed trades in the financial year
    closed = df[df["status"].isin([TradeStatus.CLOSED.value, TradeStatus.EXPIRED.value, TradeStatus.EXERCISED.value])]
    closed = closed[
        (closed["trade_date"] >= pd.Timestamp(fy_start, tz="UTC"))
        & (closed["trade_date"] <= pd.Timestamp(fy_end, tz="UTC"))
    ]

    if closed.empty:
        return TaxReport(
            rows=[], total_short_term=Decimal("0"), total_long_term=Decimal("0"),
            total_fees=Decimal("0"), fy_start=fy_start, fy_end=fy_end
        )

    rows = []
    total_st = Decimal("0")
    total_lt = Decimal("0")
    total_fees = Decimal("0")

    for _, row in closed.iterrows():
        pnl = _single_trade_realized_pnl(row)
        fees = Decimal(str(row["fees"]))
        total_fees += fees

        # Simple holding period: > 365 days = long-term
        # For now, classify all as short-term (would need entry date tracking)
        holding = "SHORT_TERM"

        if pnl >= 0:
            total_st += pnl
        else:
            total_st += pnl  # losses reduce short-term

        rows.append(TaxRow(
            ticker=row["ticker"],
            asset_type=row["asset_type"],
            trade_date=row["trade_date"].date() if hasattr(row["trade_date"], "date") else row["trade_date"],
            quantity=Decimal(str(row["quantity"])),
            entry_price=Decimal(str(row["entry_price"])),
            exit_price=Decimal(str(row["exit_price"])) if row["exit_price"] else Decimal("0"),
            realized_pnl=pnl,
            holding_period=holding,
            fees=fees,
        ))

    return TaxReport(
        rows=rows,
        total_short_term=total_st,
        total_long_term=total_lt,
        total_fees=total_fees,
        fy_start=fy_start,
        fy_end=fy_end,
    )


async def generate_dashboard_summary(db: AsyncSession, user_id: uuid.UUID) -> DashboardSummary:
    """Generate portfolio KPI summary for the dashboard."""
    df = await get_trades_df(db, user_id)

    # Fetch position data
    pos_result = await db.execute(select(Position).where(Position.user_id == user_id))
    positions = pos_result.scalars().all()

    total_realized = sum(p.realized_pnl for p in positions) if positions else Decimal("0")
    total_unrealized = sum(p.unrealized_pnl for p in positions) if positions else Decimal("0")
    total_net = sum(p.net_pnl for p in positions) if positions else Decimal("0")
    total_premium = sum(p.total_premium_collected for p in positions) if positions else Decimal("0")

    total_fees = Decimal("0")
    if not df.empty:
        total_fees = Decimal(str(df["fees"].sum()))

    win_rate = Decimal("0")
    if not df.empty:
        win_rate = calculate_win_rate(df)

    # Best/worst tickers
    best_ticker = None
    worst_ticker = None
    if positions:
        sorted_pos = sorted(positions, key=lambda p: p.net_pnl, reverse=True)
        best_ticker = sorted_pos[0].ticker if sorted_pos[0].net_pnl > 0 else None
        worst_ticker = sorted_pos[-1].ticker if sorted_pos[-1].net_pnl < 0 else None

    # Total portfolio value (sum of position values)
    portfolio_value = Decimal("0")
    for p in positions:
        portfolio_value += p.avg_entry_price * p.total_quantity

    return DashboardSummary(
        total_portfolio_value=portfolio_value,
        total_realized_pnl=total_realized,
        total_unrealized_pnl=total_unrealized,
        total_net_pnl=total_net,
        total_premium_collected=total_premium,
        total_fees=total_fees,
        open_positions=len([p for p in positions if p.total_quantity > 0]),
        total_trades=len(df) if not df.empty else 0,
        win_rate=win_rate,
        best_ticker=best_ticker,
        worst_ticker=worst_ticker,
    )


async def get_pnl_chart_data(
    db: AsyncSession, user_id: uuid.UUID, range_str: str = "1M"
) -> PnlChartResponse:
    """Fetch P&L chart data from snapshots."""
    # Determine date range
    now = date.today()
    range_map = {
        "1W": timedelta(days=7),
        "1M": timedelta(days=30),
        "3M": timedelta(days=90),
        "1Y": timedelta(days=365),
        "ALL": timedelta(days=365 * 10),
    }
    delta = range_map.get(range_str, timedelta(days=30))
    start_date = now - delta

    result = await db.execute(
        select(PnlSnapshot)
        .where(PnlSnapshot.user_id == user_id, PnlSnapshot.snapshot_date >= start_date)
        .order_by(PnlSnapshot.snapshot_date.asc())
    )
    snapshots = result.scalars().all()

    data = [
        PnlChartPoint(
            date=s.snapshot_date,
            realized_pnl=s.realized_pnl,
            unrealized_pnl=s.unrealized_pnl,
            net_pnl=s.net_pnl,
        )
        for s in snapshots
    ]

    return PnlChartResponse(data=data)

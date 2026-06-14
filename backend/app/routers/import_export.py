"""
Import/Export router: CSV import, CSV export, XLSX export.
"""

import io
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, UploadFile, Query, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

import pandas as pd

from app.database import get_db
from app.models.user import User
from app.models.trade import Trade
from app.models.position import Position
from app.schemas.trade import TradeResponse
from app.core.auth import get_current_user
from app.core.exceptions import BadRequestError
from app.services.import_service import parse_broker_csv
from app.services.position_service import recalculate_positions

router = APIRouter(tags=["import_export"])


@router.post("/import/csv", status_code=201)
async def import_csv(
    file: UploadFile = File(...),
    broker: str = Query(..., regex="^(zerodha|ibkr|robinhood|tda)$"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    Import trades from a broker CSV file.
    Supported brokers: zerodha, ibkr, robinhood, tda.
    """
    content = await file.read()

    try:
        parsed_trades = parse_broker_csv(content, broker)
    except ValueError as e:
        raise BadRequestError(str(e))

    if not parsed_trades:
        raise BadRequestError("No valid trades found in the CSV file")

    created_count = 0
    for trade_data in parsed_trades:
        trade = Trade(
            user_id=user.id,
            ticker=trade_data.ticker,
            trade_date=trade_data.trade_date,
            trade_type=trade_data.trade_type.value if hasattr(trade_data.trade_type, 'value') else trade_data.trade_type,
            asset_type=trade_data.asset_type.value if hasattr(trade_data.asset_type, 'value') else trade_data.asset_type,
            quantity=trade_data.quantity,
            entry_price=trade_data.entry_price,
            exit_price=trade_data.exit_price,
            strike_price=trade_data.strike_price,
            expiry_date=trade_data.expiry_date,
            premium_collected=trade_data.premium_collected,
            fees=trade_data.fees,
            status=trade_data.status.value if hasattr(trade_data.status, 'value') else trade_data.status,
            strategy=trade_data.strategy,
            notes=trade_data.notes,
        )
        db.add(trade)
        created_count += 1

    await db.flush()

    # Recalculate positions
    background_tasks.add_task(_recalc_bg, db, user.id)

    return {"message": f"Successfully imported {created_count} trades from {broker}", "count": created_count}


@router.get("/export/csv")
async def export_csv(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Export all trades as a CSV file."""
    result = await db.execute(
        select(Trade)
        .where(Trade.user_id == user.id)
        .order_by(Trade.trade_date.desc())
    )
    trades = result.scalars().all()

    data = []
    for t in trades:
        data.append({
            "Ticker": t.ticker,
            "Trade Date": t.trade_date.isoformat(),
            "Trade Type": t.trade_type,
            "Asset Type": t.asset_type,
            "Quantity": str(t.quantity),
            "Entry Price": str(t.entry_price),
            "Exit Price": str(t.exit_price) if t.exit_price else "",
            "Strike Price": str(t.strike_price) if t.strike_price else "",
            "Expiry Date": t.expiry_date.isoformat() if t.expiry_date else "",
            "Premium Collected": str(t.premium_collected),
            "Fees": str(t.fees),
            "Status": t.status,
            "Strategy": t.strategy or "",
            "Notes": t.notes or "",
        })

    df = pd.DataFrame(data)
    stream = io.StringIO()
    df.to_csv(stream, index=False)
    stream.seek(0)

    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=trades_export.csv"},
    )


@router.get("/export/xlsx")
async def export_xlsx(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Export full workbook with trades, positions, and summary as XLSX."""
    # Fetch trades
    trades_result = await db.execute(
        select(Trade).where(Trade.user_id == user.id).order_by(Trade.trade_date.desc())
    )
    trades = trades_result.scalars().all()

    # Fetch positions
    positions_result = await db.execute(
        select(Position).where(Position.user_id == user.id).order_by(Position.ticker.asc())
    )
    positions = positions_result.scalars().all()

    # Build trades sheet
    trades_data = []
    for t in trades:
        trades_data.append({
            "Ticker": t.ticker,
            "Trade Date": t.trade_date.isoformat(),
            "Trade Type": t.trade_type,
            "Asset Type": t.asset_type,
            "Quantity": float(t.quantity),
            "Entry Price": float(t.entry_price),
            "Exit Price": float(t.exit_price) if t.exit_price else None,
            "Strike Price": float(t.strike_price) if t.strike_price else None,
            "Expiry Date": t.expiry_date.isoformat() if t.expiry_date else None,
            "Premium Collected": float(t.premium_collected),
            "Fees": float(t.fees),
            "Status": t.status,
            "Strategy": t.strategy or "",
            "Notes": t.notes or "",
        })

    # Build positions sheet
    positions_data = []
    for p in positions:
        positions_data.append({
            "Ticker": p.ticker,
            "Asset Type": p.asset_type,
            "Total Quantity": float(p.total_quantity),
            "Avg Entry Price": float(p.avg_entry_price),
            "Realized P&L": float(p.realized_pnl),
            "Unrealized P&L": float(p.unrealized_pnl),
            "Net P&L": float(p.net_pnl),
            "Premium Collected": float(p.total_premium_collected),
        })

    # Write to XLSX in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        pd.DataFrame(trades_data).to_excel(writer, sheet_name="Trades", index=False)
        pd.DataFrame(positions_data).to_excel(writer, sheet_name="Positions", index=False)

    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=tradetracker_export.xlsx"},
    )


async def _recalc_bg(db: AsyncSession, user_id: uuid.UUID):
    """Background task wrapper."""
    try:
        await recalculate_positions(db, user_id)
        await db.commit()
    except Exception:
        await db.rollback()

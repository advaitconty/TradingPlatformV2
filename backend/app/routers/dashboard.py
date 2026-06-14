"""
Dashboard router: portfolio KPIs and P&L chart.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.schemas.report import DashboardSummary, PnlChartResponse
from app.core.auth import get_current_user
from app.services.report_service import generate_dashboard_summary, get_pnl_chart_data

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
async def dashboard_summary(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get portfolio KPI summary (total value, P&L, win rate, etc.)."""
    return await generate_dashboard_summary(db, user.id)


@router.get("/pnl-chart", response_model=PnlChartResponse)
async def pnl_chart(
    range: str = Query("1M", regex="^(1W|1M|3M|1Y|ALL)$"),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get P&L chart data for the selected time range."""
    return await get_pnl_chart_data(db, user.id, range)

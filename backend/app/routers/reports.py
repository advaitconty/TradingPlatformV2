"""
Reports router: monthly, options income, strategy, ticker, tax.
"""

from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.schemas.report import (
    MonthlyReport, OptionsIncomeReport, StrategyReport, TickerReport, TaxReport,
)
from app.core.auth import get_current_user
from app.services.report_service import (
    generate_monthly_report,
    generate_options_income_report,
    generate_strategy_report,
    generate_ticker_report,
    generate_tax_report,
)

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/monthly", response_model=MonthlyReport)
async def monthly_report(
    year: int = Query(default=2025),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Monthly P&L summary for a given year."""
    return await generate_monthly_report(db, user.id, year)


@router.get("/options-income", response_model=OptionsIncomeReport)
async def options_income_report(
    year: int = Query(default=2025),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Options premium income report for a given year."""
    return await generate_options_income_report(db, user.id, year)


@router.get("/strategy", response_model=StrategyReport)
async def strategy_report(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Strategy performance breakdown."""
    return await generate_strategy_report(db, user.id)


@router.get("/ticker", response_model=TickerReport)
async def ticker_report(
    ticker: str = Query(default=None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Performance breakdown by ticker."""
    return await generate_ticker_report(db, user.id, ticker)


@router.get("/tax", response_model=TaxReport)
async def tax_report(
    fy_start: date = Query(default=date(2024, 4, 1)),
    fy_end: date = Query(default=date(2025, 3, 31)),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Tax report with realized gains/losses for a financial year."""
    return await generate_tax_report(db, user.id, fy_start, fy_end)

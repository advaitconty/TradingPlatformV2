"""
Tests for the P&L engine.
"""

from decimal import Decimal

import pandas as pd
import pytest

from app.services.pnl_engine import (
    calculate_fifo_realized_pnl,
    calculate_option_pnl,
    calculate_unrealized_pnl,
    calculate_avg_entry_price,
    calculate_win_rate,
    compute_position_summary,
)


# ── FIFO Tests ─────────────────────────────────────────────────

class TestFIFORealizedPnL:
    def test_simple_buy_sell(self):
        """Buy 100 at $10, Sell 100 at $15 = $500 profit."""
        df = pd.DataFrame([
            {"trade_type": "BUY", "quantity": 100, "entry_price": 10.0, "exit_price": None, "fees": 0, "trade_date": "2024-01-01"},
            {"trade_type": "SELL", "quantity": 100, "entry_price": 15.0, "exit_price": 15.0, "fees": 5.0, "trade_date": "2024-02-01"},
        ])
        pnl = calculate_fifo_realized_pnl(df)
        assert pnl == Decimal("495")  # 500 - 5 fees

    def test_multiple_lots_fifo(self):
        """Buy 50@10, Buy 50@12, Sell 70@15 = FIFO match: 50*5 + 20*3 = 310."""
        df = pd.DataFrame([
            {"trade_type": "BUY", "quantity": 50, "entry_price": 10.0, "exit_price": None, "fees": 0, "trade_date": "2024-01-01"},
            {"trade_type": "BUY", "quantity": 50, "entry_price": 12.0, "exit_price": None, "fees": 0, "trade_date": "2024-01-15"},
            {"trade_type": "SELL", "quantity": 70, "entry_price": 15.0, "exit_price": 15.0, "fees": 0, "trade_date": "2024-02-01"},
        ])
        pnl = calculate_fifo_realized_pnl(df)
        assert pnl == Decimal("310")

    def test_no_sells(self):
        """Only buys = 0 realized."""
        df = pd.DataFrame([
            {"trade_type": "BUY", "quantity": 100, "entry_price": 10.0, "exit_price": None, "fees": 0, "trade_date": "2024-01-01"},
        ])
        pnl = calculate_fifo_realized_pnl(df)
        assert pnl == Decimal("0")

    def test_empty_dataframe(self):
        """Empty DF returns 0."""
        df = pd.DataFrame()
        pnl = calculate_fifo_realized_pnl(df)
        assert pnl == Decimal("0")


# ── Option P&L Tests ──────────────────────────────────────────

class TestOptionPnL:
    def test_sell_to_open_closed(self):
        """STO at $2.50, BTC at $1.00, 1 contract: (2.50 - 1.00) * 1 * 100 = $150."""
        pnl = calculate_option_pnl(
            entry_premium=Decimal("2.50"),
            exit_premium=Decimal("1.00"),
            quantity=Decimal("1"),
            trade_type="SELL_TO_OPEN",
            status="CLOSED",
        )
        assert pnl == Decimal("150.00")

    def test_sell_to_open_expired(self):
        """STO at $3.00, expired: full premium kept = $300."""
        pnl = calculate_option_pnl(
            entry_premium=Decimal("3.00"),
            exit_premium=None,
            quantity=Decimal("1"),
            trade_type="SELL_TO_OPEN",
            status="EXPIRED",
        )
        assert pnl == Decimal("300.00")

    def test_buy_to_open_closed(self):
        """BTO at $1.00, STC at $3.00, 2 contracts: (3 - 1) * 2 * 100 = $400."""
        pnl = calculate_option_pnl(
            entry_premium=Decimal("1.00"),
            exit_premium=Decimal("3.00"),
            quantity=Decimal("2"),
            trade_type="BUY_TO_OPEN",
            status="CLOSED",
        )
        assert pnl == Decimal("400.00")

    def test_buy_to_open_expired(self):
        """BTO at $2.00, expired: full loss = -$200."""
        pnl = calculate_option_pnl(
            entry_premium=Decimal("2.00"),
            exit_premium=None,
            quantity=Decimal("1"),
            trade_type="BUY_TO_OPEN",
            status="EXPIRED",
        )
        assert pnl == Decimal("-200.00")


# ── Unrealized P&L Tests ─────────────────────────────────────

class TestUnrealizedPnL:
    def test_stock_unrealized(self):
        """100 shares, avg entry $50, current $55 = $500 unrealized."""
        pnl = calculate_unrealized_pnl(
            avg_entry_price=Decimal("50"),
            current_price=Decimal("55"),
            quantity=Decimal("100"),
            asset_type="STOCK",
        )
        assert pnl == Decimal("500")

    def test_option_unrealized(self):
        """1 contract, avg entry $2, current $3.50 = (1.50) * 1 * 100 = $150."""
        pnl = calculate_unrealized_pnl(
            avg_entry_price=Decimal("2"),
            current_price=Decimal("3.50"),
            quantity=Decimal("1"),
            asset_type="CALL",
        )
        assert pnl == Decimal("150")


# ── Avg Entry Price Tests ────────────────────────────────────

class TestAvgEntryPrice:
    def test_single_lot(self):
        df = pd.DataFrame([
            {"trade_type": "BUY", "quantity": 100, "entry_price": 50.0, "trade_date": "2024-01-01"},
        ])
        avg = calculate_avg_entry_price(df)
        assert avg == Decimal("50.0")

    def test_multiple_lots(self):
        df = pd.DataFrame([
            {"trade_type": "BUY", "quantity": 100, "entry_price": 50.0, "trade_date": "2024-01-01"},
            {"trade_type": "BUY", "quantity": 100, "entry_price": 60.0, "trade_date": "2024-01-15"},
        ])
        avg = calculate_avg_entry_price(df)
        assert avg == Decimal("55.0")


# ── Win Rate Tests ───────────────────────────────────────────

class TestWinRate:
    def test_all_wins(self):
        df = pd.DataFrame([
            {"trade_type": "SELL", "asset_type": "STOCK", "quantity": 10, "entry_price": 100, "exit_price": 110, "fees": 0, "status": "CLOSED", "trade_date": "2024-01-01"},
            {"trade_type": "SELL", "asset_type": "STOCK", "quantity": 10, "entry_price": 100, "exit_price": 120, "fees": 0, "status": "CLOSED", "trade_date": "2024-02-01"},
        ])
        wr = calculate_win_rate(df)
        assert wr == Decimal("100.0")

    def test_mixed(self):
        df = pd.DataFrame([
            {"trade_type": "SELL", "asset_type": "STOCK", "quantity": 10, "entry_price": 100, "exit_price": 110, "fees": 0, "status": "CLOSED", "trade_date": "2024-01-01"},
            {"trade_type": "SELL", "asset_type": "STOCK", "quantity": 10, "entry_price": 100, "exit_price": 90, "fees": 0, "status": "CLOSED", "trade_date": "2024-02-01"},
        ])
        wr = calculate_win_rate(df)
        assert wr == Decimal("50.0")

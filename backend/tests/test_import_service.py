"""
Tests for the import service.
"""

from decimal import Decimal

import pytest

from app.services.import_service import parse_broker_csv, _normalize_trade_type, _normalize_asset_type


class TestNormalizeTradeType:
    def test_standard_types(self):
        assert _normalize_trade_type("BUY") == "BUY"
        assert _normalize_trade_type("SELL") == "SELL"
        assert _normalize_trade_type("B") == "BUY"
        assert _normalize_trade_type("S") == "SELL"

    def test_option_types(self):
        assert _normalize_trade_type("STO") == "SELL_TO_OPEN"
        assert _normalize_trade_type("BTC") == "BUY_TO_CLOSE"
        assert _normalize_trade_type("BTO") == "BUY_TO_OPEN"
        assert _normalize_trade_type("STC") == "SELL_TO_CLOSE"

    def test_case_insensitive(self):
        assert _normalize_trade_type("buy") == "BUY"
        assert _normalize_trade_type("Sell") == "SELL"


class TestNormalizeAssetType:
    def test_stock(self):
        assert _normalize_asset_type("STOCK") == "STOCK"
        assert _normalize_asset_type("Equity") == "STOCK"

    def test_options(self):
        assert _normalize_asset_type("CALL") == "CALL"
        assert _normalize_asset_type("PUT") == "PUT"

    def test_etf(self):
        assert _normalize_asset_type("ETF") == "ETF"


class TestParseBrokerCSV:
    def test_zerodha_csv(self):
        csv_content = b"""symbol,trade_date,trade_type,instrument,quantity,price,brokerage
RELIANCE,2024-01-15,BUY,STOCK,10,2500.00,20.00
TCS,2024-01-16,SELL,STOCK,5,3800.00,15.00
"""
        trades = parse_broker_csv(csv_content, "zerodha")
        assert len(trades) == 2
        assert trades[0].ticker == "RELIANCE"
        assert trades[0].quantity == Decimal("10")
        assert trades[1].ticker == "TCS"

    def test_unsupported_broker(self):
        with pytest.raises(ValueError, match="Unsupported broker"):
            parse_broker_csv(b"test", "unsupported")

    def test_empty_csv(self):
        csv_content = b"""symbol,trade_date,trade_type,instrument,quantity,price,brokerage
"""
        trades = parse_broker_csv(csv_content, "zerodha")
        assert len(trades) == 0

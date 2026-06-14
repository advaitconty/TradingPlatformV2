"""
Broker CSV import parsers.

Supports: Zerodha, IBKR, Robinhood, TDA (ThinkorSwim).
Each parser maps broker-specific columns to our unified trade schema.
"""

import io
from datetime import datetime
from decimal import Decimal
from typing import Optional

import pandas as pd

from app.schemas.trade import TradeCreate, TradeType, AssetType, TradeStatus


# ── Column mappings per broker ─────────────────────────────────

BROKER_MAPPINGS = {
    "zerodha": {
        "ticker": "symbol",
        "trade_date": "trade_date",
        "trade_type": "trade_type",
        "asset_type": "instrument",
        "quantity": "quantity",
        "entry_price": "price",
        "fees": "brokerage",
    },
    "ibkr": {
        "ticker": "Symbol",
        "trade_date": "Date/Time",
        "trade_type": "Buy/Sell",
        "asset_type": "Asset Category",
        "quantity": "Quantity",
        "entry_price": "T. Price",
        "fees": "Comm/Fee",
    },
    "robinhood": {
        "ticker": "Instrument",
        "trade_date": "Activity Date",
        "trade_type": "Trans Code",
        "asset_type": "Description",
        "quantity": "Quantity",
        "entry_price": "Price",
        "fees": "Fees",
    },
    "tda": {
        "ticker": "Symbol",
        "trade_date": "Date",
        "trade_type": "Side",
        "asset_type": "Type",
        "quantity": "Qty",
        "entry_price": "Price",
        "fees": "Commission",
    },
}


# ── Type normalization helpers ─────────────────────────────────

def _normalize_trade_type(raw: str) -> str:
    """Normalize broker-specific trade type to our enum."""
    raw_upper = str(raw).upper().strip()
    mapping = {
        "BUY": TradeType.BUY.value,
        "B": TradeType.BUY.value,
        "SELL": TradeType.SELL.value,
        "S": TradeType.SELL.value,
        "SELL_TO_OPEN": TradeType.SELL_TO_OPEN.value,
        "STO": TradeType.SELL_TO_OPEN.value,
        "BUY_TO_CLOSE": TradeType.BUY_TO_CLOSE.value,
        "BTC": TradeType.BUY_TO_CLOSE.value,
        "BUY_TO_OPEN": TradeType.BUY_TO_OPEN.value,
        "BTO": TradeType.BUY_TO_OPEN.value,
        "SELL_TO_CLOSE": TradeType.SELL_TO_CLOSE.value,
        "STC": TradeType.SELL_TO_CLOSE.value,
    }
    return mapping.get(raw_upper, TradeType.BUY.value)


def _normalize_asset_type(raw: str) -> str:
    """Normalize broker-specific asset type to our enum."""
    raw_upper = str(raw).upper().strip()
    if any(k in raw_upper for k in ["CALL", "C"]):
        return AssetType.CALL.value
    elif any(k in raw_upper for k in ["PUT", "P"]):
        return AssetType.PUT.value
    elif "FUTURE" in raw_upper or "FUT" in raw_upper:
        return AssetType.FUTURE.value
    elif "ETF" in raw_upper:
        return AssetType.ETF.value
    else:
        return AssetType.STOCK.value


def parse_broker_csv(file_content: bytes, broker: str) -> list[TradeCreate]:
    """
    Parse a CSV file from a specific broker into a list of TradeCreate objects.

    Args:
        file_content: Raw CSV bytes
        broker: Broker name (zerodha, ibkr, robinhood, tda)

    Returns:
        List of validated TradeCreate schemas
    """
    if broker not in BROKER_MAPPINGS:
        raise ValueError(f"Unsupported broker: {broker}. Supported: {list(BROKER_MAPPINGS.keys())}")

    mapping = BROKER_MAPPINGS[broker]
    df = pd.read_csv(io.BytesIO(file_content))

    # Strip whitespace from column names
    df.columns = df.columns.str.strip()

    trades: list[TradeCreate] = []

    for _, row in df.iterrows():
        try:
            ticker = str(row.get(mapping["ticker"], "")).strip().upper()
            if not ticker:
                continue

            # Parse trade date
            raw_date = str(row.get(mapping["trade_date"], ""))
            try:
                trade_date = pd.to_datetime(raw_date, utc=True).to_pydatetime()
            except Exception:
                trade_date = datetime.utcnow()

            trade_type = _normalize_trade_type(str(row.get(mapping["trade_type"], "BUY")))
            asset_type = _normalize_asset_type(str(row.get(mapping["asset_type"], "STOCK")))

            quantity = abs(Decimal(str(row.get(mapping["quantity"], 0))))
            entry_price = abs(Decimal(str(row.get(mapping["entry_price"], 0))))
            fees = abs(Decimal(str(row.get(mapping["fees"], 0))))

            trade = TradeCreate(
                ticker=ticker,
                trade_date=trade_date,
                trade_type=trade_type,
                asset_type=asset_type,
                quantity=quantity if quantity > 0 else Decimal("1"),
                entry_price=entry_price,
                fees=fees,
                premium_collected=entry_price if trade_type == TradeType.SELL_TO_OPEN.value else Decimal("0"),
                status=TradeStatus.OPEN.value,
            )
            trades.append(trade)
        except Exception as e:
            # Skip malformed rows, log in production
            continue

    return trades

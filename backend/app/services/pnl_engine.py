"""
Core P&L calculation engine.

Rules:
- FIFO matching for stocks/ETFs (first bought = first sold)
- Per-contract P&L for options: (exit_premium - entry_premium) * quantity * 100
- Realized P&L: triggered on SELL / BUY_TO_CLOSE / SELL_TO_CLOSE / EXPIRED / EXERCISED
- Unrealized P&L: (current_price - avg_entry) * open_quantity
- Net P&L = realized + unrealized - total_fees
- Premium tracking: SELL_TO_OPEN adds to premium_collected; BUY_TO_CLOSE subtracts
- Win Rate = closed_profitable_trades / total_closed_trades * 100
"""

from decimal import Decimal
from typing import Optional

import pandas as pd
import numpy as np

from app.schemas.trade import TradeType, AssetType, TradeStatus


# ── FIFO matching ──────────────────────────────────────────────

def calculate_fifo_realized_pnl(trades_df: pd.DataFrame) -> Decimal:
    """
    Calculate realized P&L using FIFO matching for stock/ETF trades.

    trades_df must have columns: trade_type, quantity, entry_price, exit_price, fees
    trades_df must be sorted by trade_date ascending.
    """
    if trades_df.empty:
        return Decimal("0")

    buy_queue: list[dict] = []  # FIFO queue of {qty, price}
    realized = Decimal("0")

    for _, row in trades_df.iterrows():
        trade_type = row["trade_type"]
        qty = Decimal(str(row["quantity"]))
        price = Decimal(str(row["entry_price"]))
        fees = Decimal(str(row.get("fees", 0)))

        if trade_type in (TradeType.BUY.value, TradeType.BUY_TO_OPEN.value):
            buy_queue.append({"qty": qty, "price": price})
        elif trade_type in (TradeType.SELL.value, TradeType.SELL_TO_CLOSE.value):
            sell_price = Decimal(str(row.get("exit_price") or price))
            remaining = qty
            while remaining > 0 and buy_queue:
                lot = buy_queue[0]
                matched = min(remaining, lot["qty"])
                realized += (sell_price - lot["price"]) * matched
                lot["qty"] -= matched
                remaining -= matched
                if lot["qty"] <= 0:
                    buy_queue.pop(0)
            realized -= fees

    return realized


def calculate_option_pnl(
    entry_premium: Decimal,
    exit_premium: Optional[Decimal],
    quantity: Decimal,
    trade_type: str,
    status: str,
    fees: Decimal = Decimal("0"),
) -> Decimal:
    """
    Calculate P&L for a single option trade.

    For SELL_TO_OPEN: profit if option expires worthless or closed at lower premium.
    For BUY_TO_OPEN: profit if closed at higher premium.
    Multiplier = 100 (standard US equity options).
    """
    multiplier = Decimal("100")

    if status in (TradeStatus.EXPIRED.value,):
        # Option expired — seller keeps full premium, buyer loses full premium
        if trade_type == TradeType.SELL_TO_OPEN.value:
            return entry_premium * quantity * multiplier - fees
        elif trade_type == TradeType.BUY_TO_OPEN.value:
            return -(entry_premium * quantity * multiplier) - fees
        return Decimal("0")

    if exit_premium is None:
        return Decimal("0")  # Still open, no realized P&L

    if trade_type in (TradeType.SELL_TO_OPEN.value,):
        # Sold to open, bought to close: profit = (entry - exit) * qty * 100
        pnl = (entry_premium - exit_premium) * quantity * multiplier
    elif trade_type in (TradeType.BUY_TO_OPEN.value,):
        # Bought to open, sold to close: profit = (exit - entry) * qty * 100
        pnl = (exit_premium - entry_premium) * quantity * multiplier
    else:
        pnl = Decimal("0")

    return pnl - fees


def calculate_unrealized_pnl(
    avg_entry_price: Decimal,
    current_price: Decimal,
    quantity: Decimal,
    asset_type: str,
) -> Decimal:
    """
    Calculate unrealized P&L for an open position.
    For options, multiply by contract size (100).
    """
    diff = current_price - avg_entry_price
    multiplier = Decimal("100") if asset_type in (AssetType.CALL.value, AssetType.PUT.value) else Decimal("1")
    return diff * quantity * multiplier


def calculate_avg_entry_price(trades_df: pd.DataFrame) -> Decimal:
    """
    Calculate the weighted average entry price from a FIFO buy queue.

    trades_df must have: trade_type, quantity, entry_price
    filtered to buy-side trades only.
    """
    buys = trades_df[
        trades_df["trade_type"].isin([TradeType.BUY.value, TradeType.BUY_TO_OPEN.value])
    ]
    if buys.empty:
        return Decimal("0")

    total_cost = (buys["quantity"].astype(float) * buys["entry_price"].astype(float)).sum()
    total_qty = buys["quantity"].astype(float).sum()
    if total_qty == 0:
        return Decimal("0")
    return Decimal(str(round(total_cost / total_qty, 6)))


def calculate_win_rate(trades_df: pd.DataFrame) -> Decimal:
    """
    Win rate = profitable closed trades / total closed trades * 100.
    """
    closed = trades_df[trades_df["status"].isin([
        TradeStatus.CLOSED.value, TradeStatus.EXPIRED.value, TradeStatus.EXERCISED.value
    ])]
    if closed.empty:
        return Decimal("0")

    # A trade is profitable if its realized P&L > 0
    profitable = 0
    for _, row in closed.iterrows():
        pnl = _single_trade_realized_pnl(row)
        if pnl > 0:
            profitable += 1

    return Decimal(str(round(profitable / len(closed) * 100, 2)))


def _single_trade_realized_pnl(row) -> Decimal:
    """Compute realized P&L for a single closed trade row."""
    trade_type = row["trade_type"]
    asset_type = row["asset_type"]
    qty = Decimal(str(row["quantity"]))
    entry = Decimal(str(row["entry_price"]))
    exit_p = Decimal(str(row["exit_price"])) if row.get("exit_price") is not None else None
    fees = Decimal(str(row.get("fees", 0)))

    if asset_type in (AssetType.CALL.value, AssetType.PUT.value):
        return calculate_option_pnl(entry, exit_p, qty, trade_type, row.get("status", "CLOSED"), fees)
    else:
        if exit_p is None:
            return Decimal("0")
        if trade_type in (TradeType.SELL.value, TradeType.SELL_TO_CLOSE.value):
            return (exit_p - entry) * qty - fees
        elif trade_type in (TradeType.BUY.value,):
            return (exit_p - entry) * qty - fees
        return Decimal("0")


def compute_position_summary(trades_df: pd.DataFrame, current_price: Optional[Decimal] = None) -> dict:
    """
    Compute a full position summary from a trades DataFrame for a single ticker+asset.

    Returns dict with: total_quantity, avg_entry_price, realized_pnl, unrealized_pnl,
                       net_pnl, total_premium_collected, total_fees
    """
    if trades_df.empty:
        return {
            "total_quantity": Decimal("0"),
            "avg_entry_price": Decimal("0"),
            "realized_pnl": Decimal("0"),
            "unrealized_pnl": Decimal("0"),
            "net_pnl": Decimal("0"),
            "total_premium_collected": Decimal("0"),
            "total_fees": Decimal("0"),
        }

    asset_type = trades_df.iloc[0]["asset_type"]
    sorted_df = trades_df.sort_values("trade_date")

    # Calculate realized P&L
    if asset_type in (AssetType.CALL.value, AssetType.PUT.value):
        realized = Decimal("0")
        for _, row in sorted_df.iterrows():
            if row["status"] in (TradeStatus.CLOSED.value, TradeStatus.EXPIRED.value, TradeStatus.EXERCISED.value):
                realized += _single_trade_realized_pnl(row)
    else:
        realized = calculate_fifo_realized_pnl(sorted_df)

    # Open quantity
    buy_types = [TradeType.BUY.value, TradeType.BUY_TO_OPEN.value]
    sell_types = [TradeType.SELL.value, TradeType.SELL_TO_CLOSE.value, TradeType.BUY_TO_CLOSE.value]

    total_bought = sorted_df[sorted_df["trade_type"].isin(buy_types)]["quantity"].astype(float).sum()
    total_sold = sorted_df[sorted_df["trade_type"].isin(sell_types)]["quantity"].astype(float).sum()

    # For SELL_TO_OPEN, we have a short position
    sto_types = [TradeType.SELL_TO_OPEN.value]
    total_sto = sorted_df[sorted_df["trade_type"].isin(sto_types)]["quantity"].astype(float).sum()
    total_btc = sorted_df[sorted_df["trade_type"].isin([TradeType.BUY_TO_CLOSE.value])]["quantity"].astype(float).sum()

    open_long = Decimal(str(total_bought - total_sold))
    open_short = Decimal(str(total_sto - total_btc))
    open_qty = max(open_long, Decimal("0")) + max(open_short, Decimal("0"))

    # Average entry price
    avg_entry = calculate_avg_entry_price(sorted_df)

    # Unrealized P&L
    unrealized = Decimal("0")
    if current_price is not None and open_qty > 0:
        unrealized = calculate_unrealized_pnl(avg_entry, current_price, open_qty, asset_type)

    # Premium collected
    premium = Decimal("0")
    sto_trades = sorted_df[sorted_df["trade_type"] == TradeType.SELL_TO_OPEN.value]
    if not sto_trades.empty:
        premium = Decimal(str(sto_trades["premium_collected"].astype(float).sum()))

    # Total fees
    total_fees = Decimal(str(sorted_df["fees"].astype(float).sum()))

    net = realized + unrealized

    return {
        "total_quantity": open_qty,
        "avg_entry_price": avg_entry,
        "realized_pnl": realized,
        "unrealized_pnl": unrealized,
        "net_pnl": net,
        "total_premium_collected": premium,
        "total_fees": total_fees,
    }

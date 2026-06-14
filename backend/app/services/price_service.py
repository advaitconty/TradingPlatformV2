"""
Live price fetching service with Redis caching (TTL: 60s).
Falls back to yfinance for price data.
"""

import json
import logging
from decimal import Decimal
from typing import Optional

import redis.asyncio as aioredis
import yfinance as yf

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

PRICE_CACHE_TTL = 60  # seconds

_redis_client: Optional[aioredis.Redis] = None


async def get_redis() -> aioredis.Redis:
    """Get or create the global Redis client."""
    global _redis_client
    if _redis_client is None:
        _redis_client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis_client


async def get_live_price(ticker: str) -> Optional[Decimal]:
    """
    Fetch live price for a ticker. Checks Redis cache first (TTL 60s),
    then falls back to yfinance.
    """
    cache_key = f"price:{ticker.upper()}"

    try:
        r = await get_redis()
        cached = await r.get(cache_key)
        if cached is not None:
            return Decimal(cached)
    except Exception as e:
        logger.warning(f"Redis cache miss for {ticker}: {e}")

    # Fetch from yfinance
    try:
        stock = yf.Ticker(ticker.upper())
        hist = stock.history(period="1d")
        if hist.empty:
            return None
        price = Decimal(str(round(hist["Close"].iloc[-1], 6)))
    except Exception as e:
        logger.error(f"yfinance error for {ticker}: {e}")
        return None

    # Cache the result in Redis
    try:
        r = await get_redis()
        await r.setex(cache_key, PRICE_CACHE_TTL, str(price))
    except Exception as e:
        logger.warning(f"Redis set error for {ticker}: {e}")

    return price


async def get_bulk_prices(tickers: list[str]) -> dict[str, Optional[Decimal]]:
    """Fetch prices for multiple tickers."""
    results = {}
    for ticker in tickers:
        results[ticker] = await get_live_price(ticker)
    return results


async def close_redis():
    """Close the Redis connection on shutdown."""
    global _redis_client
    if _redis_client is not None:
        await _redis_client.close()
        _redis_client = None

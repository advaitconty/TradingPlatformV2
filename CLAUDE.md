# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A full-stack trade tracking and P&L analysis application. Users log stock, ETF, options, and futures trades; the backend computes realized/unrealized P&L, fetches live prices via yfinance with Redis caching, and exposes REST endpoints. The frontend is a dark-themed React SPA with charts and reports.

**Stack**: FastAPI (Python 3.12) + SQLAlchemy 2.0 async + Alembic | React 18 + TypeScript + Vite + Tailwind | PostgreSQL 16 | Redis 7

## Local Development (without Docker)

The `localSetup.md` script covers the full flow. Key steps:

```bash
# Start Postgres (macOS Homebrew)
brew services run postgresql@18

# Backend — from repo root
cd backend
source venv/bin/activate        # or ../venv/bin/activate
export DATABASE_URL="postgresql+asyncpg://trader:secret@localhost:5432/tradetracker"
export REDIS_URL="redis://localhost:6379"
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Frontend — separate terminal
cd frontend
VITE_API_BASE_URL="http://localhost:8000/api/v1" npm run dev
```

URLs: Frontend `http://localhost:3000` | API `http://localhost:8000/docs`

## Docker (full stack)

```bash
docker compose up --build
```

Runs postgres, redis, backend (with `alembic upgrade head` on start), and frontend.

## Common Commands

| Task | Command |
|------|---------|
| Run all backend tests | `cd backend && pytest` |
| Run a single test file | `cd backend && pytest tests/test_pnl_engine.py` |
| Run a single test | `cd backend && pytest tests/test_pnl_engine.py::TestFIFORealizedPnL::test_simple_buy_sell` |
| Create a DB migration | `cd backend && alembic revision -m "description"` |
| Apply migrations | `cd backend && alembic upgrade head` |
| Frontend type check + build | `cd frontend && npm run build` |
| Frontend lint | `cd frontend && npm run lint` |
| Frontend dev server | `cd frontend && npm run dev` |

## Architecture

### Backend (`backend/app/`)

- **`main.py`** — FastAPI app factory; mounts all routers under `/api/v1`; CORS allows localhost:3000 and localhost:5173
- **`config.py`** — Pydantic `Settings` loaded from env; cached via `@lru_cache`
- **`database.py`** — Async SQLAlchemy engine (pool_size=20); `get_db` dependency auto-commits/rolls back per request
- **`core/auth.py`** — JWT creation and `get_current_user` FastAPI dependency (access + refresh tokens)
- **`models/`** — SQLAlchemy ORM: `User`, `Trade`, `Position`, `PnLSnapshot`, `PriceCache`
- **`schemas/`** — Pydantic request/response models; `TradeType`, `AssetType`, `TradeStatus` enums live in `schemas/trade.py`
- **`routers/`** — Thin route handlers; delegate business logic to services
- **`services/pnl_engine.py`** — Core calculation logic (pure functions, no DB calls):
  - FIFO matching for stocks/ETFs
  - Per-contract (×100 multiplier) P&L for options
  - `compute_position_summary()` is the main entry point
- **`services/price_service.py`** — Fetches prices via yfinance, caches in Redis with 60s TTL; degrades gracefully when Redis is unavailable
- **`services/import_service.py`** — CSV import for Zerodha, IBKR, Robinhood, TDA formats
- **`alembic/versions/`** — Migration files; `env.py` imports all models from `app.models`

### Frontend (`frontend/src/`)

- **`store/AuthContext.tsx`** — React Context for auth state; tokens stored in `localStorage`
- **`api/client.ts`** — Axios instance with JWT request interceptor and 401→refresh retry logic
- **`api/`** — One file per domain (`trades.ts`, `positions.ts`, `dashboard.ts`, `reports.ts`)
- **`App.tsx`** — React Router v6 with a `ProtectedRoute` wrapper; all non-login routes are behind auth
- **`hooks/useKeyboardShortcuts.ts`** — Global shortcuts: D=Dashboard, N=New Trade, H=History, T=Ticker P&L, R=Reports
- **`components/`** — Organized by feature: `dashboard/`, `forms/`, `layout/`, `positions/`, `reports/`, `trades/`
- **`utils/formatters.ts`** — Currency and number formatting helpers used across components

### Testing

Backend tests use `pytest-asyncio` with `asyncio_mode = "auto"` (set in `pytest.ini`). Test files: `test_pnl_engine.py`, `test_trades_api.py`, `test_import_service.py`. The pnl_engine tests are pure unit tests (no DB). API tests use `httpx`.

### Data Flow for P&L

1. Trades stored in `trades` table with `trade_type` (BUY/SELL/BUY_TO_OPEN/SELL_TO_OPEN/BUY_TO_CLOSE/SELL_TO_CLOSE/EXPIRED/EXERCISED) and `asset_type` (STOCK/ETF/CALL/PUT/FUTURE)
2. `position_service.py` loads trades from DB, converts to pandas DataFrame, calls `pnl_engine.compute_position_summary()`
3. Live price fetched via `price_service.get_live_price()` and passed as `current_price` for unrealized P&L
4. `pnl_snapshots` table stores historical portfolio-level P&L for the chart

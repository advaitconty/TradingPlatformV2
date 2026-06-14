# Trade Tracking & P&L Application

A full-stack trade tracking and P&L analysis platform built with FastAPI, React, PostgreSQL, and Redis.

## Architecture

- **Backend**: FastAPI (Python 3.12) + SQLAlchemy 2.0 (async) + Alembic
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Database**: PostgreSQL 16
- **Cache**: Redis 7 (live price caching)
- **Infrastructure**: Docker Compose

## Quick Start

```bash
# 1. Clone and start all services
docker compose up --build

# 2. Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

## Project Structure

```
backend/
├── app/
│   ├── alembic/          # Database migrations
│   ├── core/             # Auth (JWT), security, exceptions
│   ├── models/           # SQLAlchemy ORM models
│   ├── routers/          # API route handlers
│   ├── schemas/          # Pydantic request/response schemas
│   ├── services/         # Business logic (P&L engine, prices, imports)
│   ├── config.py         # App configuration
│   ├── database.py       # Async DB setup
│   └── main.py           # FastAPI application
├── tests/                # Pytest test suite
├── Dockerfile
└── requirements.txt

frontend/
├── src/
│   ├── api/              # Axios API client + endpoint modules
│   ├── components/       # Reusable UI components
│   │   ├── dashboard/    # KPI cards, P&L chart, asset breakdown
│   │   ├── forms/        # Trade entry & close forms
│   │   ├── layout/       # Sidebar, TopBar, Layout wrapper
│   │   ├── positions/    # Position cards & ticker detail
│   │   ├── reports/      # Monthly, options, strategy, tax reports
│   │   └── trades/       # Trade table & filters
│   ├── hooks/            # Custom React hooks
│   ├── pages/            # Route-level page components
│   ├── store/            # Auth context (React Context API)
│   ├── types/            # TypeScript interfaces
│   ├── utils/            # Formatters, helpers
│   ├── App.tsx           # Router setup
│   └── main.tsx          # Entry point
├── Dockerfile
└── package.json
```

## Features

- **Trade Entry**: Add BUY/SELL trades for stocks, ETFs, options, futures
- **P&L Engine**: FIFO matching, per-contract option calculations
- **Live Prices**: Real-time price fetching via yfinance with Redis caching
- **Dashboard**: Portfolio overview with KPI cards, P&L charts, top movers
- **Reports**: Monthly P&L, options income, strategy performance, tax reports
- **Import/Export**: CSV import (Zerodha, IBKR, Robinhood, TDA) and export
- **Keyboard Shortcuts**: D=Dashboard, N=New Trade, H=History, T=Ticker P&L, R=Reports
- **Dark Theme**: Custom dark UI with green/red P&L indicators

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/refresh` | Refresh JWT token |
| GET | `/api/v1/trades` | List trades (filtered, paginated) |
| POST | `/api/v1/trades` | Create trade |
| PUT | `/api/v1/trades/:id` | Update trade |
| DELETE | `/api/v1/trades/:id` | Delete trade |
| POST | `/api/v1/trades/:id/close` | Close a trade |
| GET | `/api/v1/positions` | List positions |
| GET | `/api/v1/positions/:ticker` | Position detail |
| GET | `/api/v1/dashboard/summary` | Dashboard KPIs |
| GET | `/api/v1/dashboard/pnl-chart` | P&L chart data |
| GET | `/api/v1/reports/monthly` | Monthly P&L report |
| GET | `/api/v1/reports/options-income` | Options income report |
| GET | `/api/v1/reports/strategy` | Strategy performance |
| GET | `/api/v1/reports/tax` | Tax report |
| POST | `/api/v1/import/csv` | Import trades from CSV |
| GET | `/api/v1/export/csv` | Export trades as CSV |
| GET | `/api/v1/export/xlsx` | Export trades as Excel |

## Environment Variables

See `.env` for all configuration. Key variables:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Secret key for JWT tokens |
| `PRICE_API_KEY` | Optional API key for price service |

## Running Tests

```bash
cd backend
pip install -r requirements.txt
pytest
```

## Database Migrations

```bash
cd backend
alembic upgrade head    # Apply all migrations
alembic revision -m "description"  # Create new migration
```

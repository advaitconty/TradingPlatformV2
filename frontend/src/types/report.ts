/**
 * Report and dashboard types matching the backend schema.
 */

export interface DashboardSummary {
  total_portfolio_value: number;
  total_realized_pnl: number;
  total_unrealized_pnl: number;
  total_net_pnl: number;
  total_premium_collected: number;
  total_fees: number;
  open_positions: number;
  total_trades: number;
  win_rate: number;
  best_ticker: string | null;
  worst_ticker: string | null;
}

export interface PnlChartPoint {
  date: string;
  realized_pnl: number;
  unrealized_pnl: number;
  net_pnl: number;
}

export interface PnlChartResponse {
  data: PnlChartPoint[];
}

export interface MonthlyRow {
  month: string;
  realized_pnl: number;
  unrealized_pnl: number;
  net_pnl: number;
  total_trades: number;
  premium_collected: number;
}

export interface MonthlyReport {
  rows: MonthlyRow[];
  year: number;
}

export interface OptionsIncomeRow {
  month: string;
  premium_collected: number;
  premium_paid: number;
  net_premium: number;
  contracts_sold: number;
  contracts_closed: number;
}

export interface OptionsIncomeReport {
  rows: OptionsIncomeRow[];
  year: number;
  total_net_premium: number;
}

export interface StrategyRow {
  strategy: string;
  total_trades: number;
  realized_pnl: number;
  win_rate: number;
  avg_return: number;
}

export interface StrategyReport {
  rows: StrategyRow[];
}

export interface TickerRow {
  ticker: string;
  asset_type: string;
  total_trades: number;
  realized_pnl: number;
  unrealized_pnl: number;
  net_pnl: number;
  win_rate: number;
}

export interface TickerReport {
  rows: TickerRow[];
}

export interface TaxRow {
  ticker: string;
  asset_type: string;
  trade_date: string;
  quantity: number;
  entry_price: number;
  exit_price: number;
  realized_pnl: number;
  holding_period: string;
  fees: number;
}

export interface TaxReport {
  rows: TaxRow[];
  total_short_term: number;
  total_long_term: number;
  total_fees: number;
  fy_start: string;
  fy_end: string;
}

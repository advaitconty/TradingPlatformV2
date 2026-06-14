/**
 * Trade types matching the backend schema.
 */

export type TradeType = 'BUY' | 'SELL' | 'SELL_TO_OPEN' | 'BUY_TO_CLOSE' | 'BUY_TO_OPEN' | 'SELL_TO_CLOSE';
export type AssetType = 'STOCK' | 'CALL' | 'PUT' | 'FUTURE' | 'ETF';
export type TradeStatus = 'OPEN' | 'CLOSED' | 'EXPIRED' | 'EXERCISED';

export interface Trade {
  id: string;
  user_id: string;
  ticker: string;
  trade_date: string;
  trade_type: TradeType;
  asset_type: AssetType;
  quantity: number;
  entry_price: number;
  exit_price: number | null;
  strike_price: number | null;
  expiry_date: string | null;
  premium_collected: number;
  fees: number;
  status: TradeStatus;
  strategy: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TradeCreate {
  ticker: string;
  trade_date: string;
  trade_type: TradeType;
  asset_type: AssetType;
  quantity: number;
  entry_price: number;
  exit_price?: number;
  strike_price?: number;
  expiry_date?: string;
  premium_collected?: number;
  fees?: number;
  status?: TradeStatus;
  strategy?: string;
  notes?: string;
}

export interface TradeUpdate extends Partial<TradeCreate> {}

export interface CloseTrade {
  exit_price: number;
  fees?: number;
  notes?: string;
}

export interface TradeListResponse {
  trades: Trade[];
  total: number;
  page: number;
  limit: number;
}

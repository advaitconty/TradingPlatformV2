/**
 * Position types matching the backend schema.
 */

export interface Position {
  id: string;
  user_id: string;
  ticker: string;
  asset_type: string;
  total_quantity: number;
  avg_entry_price: number;
  total_premium_collected: number;
  realized_pnl: number;
  unrealized_pnl: number;
  net_pnl: number;
  last_updated: string;
  current_price: number | null;
}

export interface PositionListResponse {
  positions: Position[];
  total_realized: number;
  total_unrealized: number;
  total_net: number;
}

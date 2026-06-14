/**
 * Trade API functions.
 */

import client from './client';
import type { Trade, TradeCreate, TradeUpdate, CloseTrade, TradeListResponse } from '../types/trade';

export interface TradeFilters {
  ticker?: string;
  status?: string;
  asset_type?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export const tradesApi = {
  list: async (filters: TradeFilters = {}): Promise<TradeListResponse> => {
    const { data } = await client.get('/trades', { params: filters });
    return data;
  },

  create: async (trade: TradeCreate): Promise<Trade> => {
    const { data } = await client.post('/trades', trade);
    return data;
  },

  update: async (id: string, trade: TradeUpdate): Promise<Trade> => {
    const { data } = await client.put(`/trades/${id}`, trade);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await client.delete(`/trades/${id}`);
  },

  close: async (id: string, body: CloseTrade): Promise<Trade> => {
    const { data } = await client.post(`/trades/${id}/close`, body);
    return data;
  },
};

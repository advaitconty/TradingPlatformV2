/**
 * Positions API functions.
 */

import client from './client';
import type { Position, PositionListResponse } from '../types/position';

export const positionsApi = {
  list: async (): Promise<PositionListResponse> => {
    const { data } = await client.get('/positions');
    return data;
  },

  getByTicker: async (ticker: string): Promise<Position> => {
    const { data } = await client.get(`/positions/${ticker}`);
    return data;
  },
};

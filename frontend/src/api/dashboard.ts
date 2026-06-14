/**
 * Dashboard API functions.
 */

import client from './client';
import type { DashboardSummary, PnlChartResponse } from '../types/report';

export const dashboardApi = {
  getSummary: async (): Promise<DashboardSummary> => {
    const { data } = await client.get('/dashboard/summary');
    return data;
  },

  getPnlChart: async (range: string = '1M'): Promise<PnlChartResponse> => {
    const { data } = await client.get('/dashboard/pnl-chart', { params: { range } });
    return data;
  },
};

/**
 * Reports API functions.
 */

import client from './client';
import type {
  MonthlyReport,
  OptionsIncomeReport,
  StrategyReport,
  TickerReport,
  TaxReport,
} from '../types/report';

export const reportsApi = {
  monthly: async (year: number): Promise<MonthlyReport> => {
    const { data } = await client.get('/reports/monthly', { params: { year } });
    return data;
  },

  optionsIncome: async (year: number): Promise<OptionsIncomeReport> => {
    const { data } = await client.get('/reports/options-income', { params: { year } });
    return data;
  },

  strategy: async (): Promise<StrategyReport> => {
    const { data } = await client.get('/reports/strategy');
    return data;
  },

  ticker: async (ticker?: string): Promise<TickerReport> => {
    const { data } = await client.get('/reports/ticker', { params: ticker ? { ticker } : {} });
    return data;
  },

  tax: async (fy_start: string, fy_end: string): Promise<TaxReport> => {
    const { data } = await client.get('/reports/tax', { params: { fy_start, fy_end } });
    return data;
  },
};

export const importExportApi = {
  importCsv: async (file: File, broker: string): Promise<{ message: string; count: number }> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await client.post(`/import/csv?broker=${broker}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  exportCsv: async (): Promise<Blob> => {
    const { data } = await client.get('/export/csv', { responseType: 'blob' });
    return data;
  },

  exportXlsx: async (): Promise<Blob> => {
    const { data } = await client.get('/export/xlsx', { responseType: 'blob' });
    return data;
  },
};

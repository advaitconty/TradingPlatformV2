/**
 * Trade History page — filters + sortable paginated trade table.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { tradesApi, type TradeFilters as TFilters } from '../api/trades';
import type { Trade, TradeListResponse } from '../types/trade';
import TradeFilters from '../components/trades/TradeFilters';
import TradeTable from '../components/trades/TradeTable';
import { importExportApi } from '../api/reports';
import { saveAs } from 'file-saver';

export default function TradeHistory() {
  const [filters, setFilters] = useState<TFilters>({ page: 1, limit: 25 });
  const [result, setResult] = useState<TradeListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTrades = useCallback(async () => {
    setLoading(true);
    try {
      const data = await tradesApi.list(filters);
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTrades();
  }, [fetchTrades]);

  const handleFilterChange = (f: Partial<TFilters>) => {
    setFilters((prev) => ({ ...prev, ...f, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const handleExportCsv = async () => {
    try {
      const blob = await importExportApi.exportCsv();
      saveAs(blob, 'trades.csv');
    } catch { /* swallow */ }
  };

  const handleImportSuccess = () => {
    fetchTrades();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-text-primary">Trade History</h1>

        <div className="flex items-center gap-2">
          {/* CSV import */}
          <label className="btn-secondary text-sm cursor-pointer">
            Import CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  await importExportApi.importCsv(file, 'zerodha');
                  handleImportSuccess();
                } catch { /* swallow */ }
                e.target.value = '';
              }}
            />
          </label>

          <button onClick={handleExportCsv} className="btn-secondary text-sm">
            Export CSV
          </button>
        </div>
      </div>

      <TradeFilters filters={filters} onChange={handleFilterChange} />

      {loading ? (
        <div className="text-text-muted py-8 text-center">Loading trades...</div>
      ) : result ? (
        <>
          <TradeTable trades={result.trades} onTradeUpdated={fetchTrades} />

          {/* Pagination */}
          {result.total > (filters.limit || 25) && (
            <div className="flex items-center justify-between text-sm text-text-muted">
              <span>
                Showing {((filters.page || 1) - 1) * (filters.limit || 25) + 1}–
                {Math.min((filters.page || 1) * (filters.limit || 25), result.total)} of {result.total}
              </span>
              <div className="flex gap-2">
                <button
                  className="btn-secondary text-xs"
                  disabled={(filters.page || 1) <= 1}
                  onClick={() => handlePageChange((filters.page || 1) - 1)}
                >
                  Prev
                </button>
                <button
                  className="btn-secondary text-xs"
                  disabled={(filters.page || 1) * (filters.limit || 25) >= result.total}
                  onClick={() => handlePageChange((filters.page || 1) + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-text-muted py-8 text-center">No trades found</div>
      )}
    </div>
  );
}

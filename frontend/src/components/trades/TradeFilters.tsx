/**
 * Trade filters bar — ticker, status, asset type, date range.
 */

import React from 'react';
import type { TradeFilters } from '../../api/trades';

interface TradeFiltersProps {
  filters: TradeFilters;
  onChange: (filters: TradeFilters) => void;
}

export default function TradeFilterBar({ filters, onChange }: TradeFiltersProps) {
  const update = (key: string, value: string) => {
    onChange({ ...filters, [key]: value || undefined, page: 1 });
  };

  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <input
        type="text"
        placeholder="Ticker..."
        value={filters.ticker || ''}
        onChange={(e) => update('ticker', e.target.value.toUpperCase())}
        className="input-field w-32 text-sm"
      />

      <select
        value={filters.status || ''}
        onChange={(e) => update('status', e.target.value)}
        className="input-field w-32 text-sm"
      >
        <option value="">All Status</option>
        <option value="OPEN">Open</option>
        <option value="CLOSED">Closed</option>
        <option value="EXPIRED">Expired</option>
        <option value="EXERCISED">Exercised</option>
      </select>

      <select
        value={filters.asset_type || ''}
        onChange={(e) => update('asset_type', e.target.value)}
        className="input-field w-32 text-sm"
      >
        <option value="">All Assets</option>
        <option value="STOCK">Stock</option>
        <option value="ETF">ETF</option>
        <option value="CALL">Call</option>
        <option value="PUT">Put</option>
        <option value="FUTURE">Future</option>
      </select>

      <input
        type="date"
        value={filters.from || ''}
        onChange={(e) => update('from', e.target.value)}
        className="input-field w-40 text-sm"
        placeholder="From"
      />

      <input
        type="date"
        value={filters.to || ''}
        onChange={(e) => update('to', e.target.value)}
        className="input-field w-40 text-sm"
        placeholder="To"
      />

      <button
        onClick={() => onChange({ page: 1, limit: 50 })}
        className="btn-secondary text-sm"
      >
        Reset
      </button>
    </div>
  );
}

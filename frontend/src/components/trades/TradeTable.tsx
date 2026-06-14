/**
 * TradeTable — sortable, filterable, color-coded trade table.
 */

import React, { useState } from 'react';
import { Trash2, XCircle } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { pnlColor, statusColor } from '../../utils/pnlColors';
import CloseTradeForm from '../forms/CloseTradeForm';
import type { Trade } from '../../types/trade';
import { tradesApi } from '../../api/trades';

interface TradeTableProps {
  trades: Trade[];
  onRefresh: () => void;
}

export default function TradeTable({ trades, onRefresh }: TradeTableProps) {
  const [closingTrade, setClosingTrade] = useState<Trade | null>(null);
  const [sortField, setSortField] = useState<string>('trade_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const sorted = [...trades].sort((a, b) => {
    const aVal = (a as any)[sortField];
    const bVal = (b as any)[sortField];
    const cmp = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const handleCloseTrade = async (data: { exit_price: number; fees: number; notes?: string }) => {
    if (!closingTrade) return;
    await tradesApi.close(closingTrade.id, data);
    setClosingTrade(null);
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this trade?')) return;
    await tradesApi.delete(id);
    onRefresh();
  };

  const SortHeader = ({ field, label }: { field: string; label: string }) => (
    <th
      className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider cursor-pointer hover:text-text-primary"
      onClick={() => handleSort(field)}
    >
      {label}
      {sortField === field && (
        <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>
      )}
    </th>
  );

  if (trades.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-text-muted">No trades found. Start by adding a trade!</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-border">
            <tr>
              <SortHeader field="ticker" label="Ticker" />
              <SortHeader field="trade_date" label="Date" />
              <SortHeader field="trade_type" label="Type" />
              <SortHeader field="asset_type" label="Asset" />
              <SortHeader field="quantity" label="Qty" />
              <SortHeader field="entry_price" label="Entry" />
              <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase">Exit</th>
              <SortHeader field="fees" label="Fees" />
              <SortHeader field="status" label="Status" />
              <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase">Strategy</th>
              <th className="px-3 py-3 text-right text-xs font-medium text-text-muted uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sorted.map((trade) => (
              <tr
                key={trade.id}
                className="hover:bg-surface-hover transition-colors cursor-pointer"
                onClick={() => trade.status === 'OPEN' && setClosingTrade(trade)}
              >
                <td className="px-3 py-3">
                  <span className="font-mono font-bold text-sm text-text-primary">{trade.ticker}</span>
                </td>
                <td className="px-3 py-3 text-sm text-text-secondary">
                  {formatDate(trade.trade_date)}
                </td>
                <td className="px-3 py-3">
                  <span className="text-xs font-medium px-2 py-1 rounded bg-background text-text-secondary">
                    {trade.trade_type.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-3 py-3 text-sm text-text-secondary">{trade.asset_type}</td>
                <td className="px-3 py-3 font-mono text-sm">{Number(trade.quantity)}</td>
                <td className="px-3 py-3 font-mono text-sm">{formatCurrency(Number(trade.entry_price))}</td>
                <td className="px-3 py-3 font-mono text-sm text-text-muted">
                  {trade.exit_price ? formatCurrency(Number(trade.exit_price)) : '--'}
                </td>
                <td className="px-3 py-3 font-mono text-sm text-text-muted">
                  {formatCurrency(Number(trade.fees))}
                </td>
                <td className="px-3 py-3">
                  <span
                    className="text-xs font-medium px-2 py-1 rounded"
                    style={{
                      color: statusColor(trade.status),
                      backgroundColor: `${statusColor(trade.status)}15`,
                    }}
                  >
                    {trade.status}
                  </span>
                </td>
                <td className="px-3 py-3 text-sm text-text-muted">{trade.strategy || '--'}</td>
                <td className="px-3 py-3 text-right">
                  <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                    {trade.status === 'OPEN' && (
                      <button
                        onClick={() => setClosingTrade(trade)}
                        className="text-blue hover:text-blue/80 transition-colors"
                        title="Close trade"
                      >
                        <XCircle size={16} />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(trade.id)}
                      className="text-text-muted hover:text-red transition-colors"
                      title="Delete trade"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Close trade modal */}
      {closingTrade && (
        <CloseTradeForm
          trade={closingTrade}
          onClose={() => setClosingTrade(null)}
          onSubmit={handleCloseTrade}
        />
      )}
    </>
  );
}

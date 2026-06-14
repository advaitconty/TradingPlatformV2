/**
 * TickerDetail — full P&L breakdown for a specific ticker.
 */

import React, { useEffect, useState } from 'react';
import { formatCurrency, formatPnl, formatDate } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import { positionsApi } from '../../api/positions';
import { tradesApi } from '../../api/trades';
import type { Position } from '../../types/position';
import type { Trade } from '../../types/trade';

interface TickerDetailProps {
  ticker: string;
  onBack: () => void;
}

export default function TickerDetail({ ticker, onBack }: TickerDetailProps) {
  const [position, setPosition] = useState<Position | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [pos, tradeRes] = await Promise.all([
          positionsApi.getByTicker(ticker).catch(() => null),
          tradesApi.list({ ticker, limit: 200 }),
        ]);
        setPosition(pos);
        setTrades(tradeRes.trades);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [ticker]);

  if (loading) {
    return <div className="text-center py-12 text-text-muted">Loading...</div>;
  }

  return (
    <div>
      <button onClick={onBack} className="btn-secondary mb-4 text-sm">
        ← Back to positions
      </button>

      <div className="card mb-6">
        <h2 className="text-2xl font-mono font-bold text-text-primary mb-4">{ticker}</h2>
        {position ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-text-muted text-xs uppercase">Quantity</p>
              <p className="font-mono text-lg">{Number(position.total_quantity)}</p>
            </div>
            <div>
              <p className="text-text-muted text-xs uppercase">Avg Entry</p>
              <p className="font-mono text-lg">{formatCurrency(Number(position.avg_entry_price))}</p>
            </div>
            <div>
              <p className="text-text-muted text-xs uppercase">Realized P&L</p>
              <p className="font-mono text-lg" style={{ color: pnlColor(Number(position.realized_pnl)) }}>
                {formatPnl(Number(position.realized_pnl))}
              </p>
            </div>
            <div>
              <p className="text-text-muted text-xs uppercase">Net P&L</p>
              <p className="font-mono text-lg" style={{ color: pnlColor(Number(position.net_pnl)) }}>
                {formatPnl(Number(position.net_pnl))}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-text-muted">No open position found</p>
        )}
      </div>

      {/* Trade history for this ticker */}
      <div className="card">
        <h3 className="text-lg font-bold text-text-primary mb-4">Trade History</h3>
        {trades.length === 0 ? (
          <p className="text-text-muted">No trades found for {ticker}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Date</th>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Type</th>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Qty</th>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Entry</th>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Exit</th>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Fees</th>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {trades.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-hover">
                    <td className="px-3 py-2 text-text-secondary">{formatDate(t.trade_date)}</td>
                    <td className="px-3 py-2">{t.trade_type.replace(/_/g, ' ')}</td>
                    <td className="px-3 py-2 font-mono">{Number(t.quantity)}</td>
                    <td className="px-3 py-2 font-mono">{formatCurrency(Number(t.entry_price))}</td>
                    <td className="px-3 py-2 font-mono text-text-muted">
                      {t.exit_price ? formatCurrency(Number(t.exit_price)) : '--'}
                    </td>
                    <td className="px-3 py-2 font-mono text-text-muted">{formatCurrency(Number(t.fees))}</td>
                    <td className="px-3 py-2 text-xs">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

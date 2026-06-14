/**
 * Ticker P&L page — lists positions and shows per-ticker detail.
 */

import React, { useEffect, useState } from 'react';
import { positionsApi } from '../api/positions';
import type { Position, PositionListResponse } from '../types/position';
import PositionCard from '../components/positions/PositionCard';
import TickerDetail from '../components/positions/TickerDetail';
import { formatPnl } from '../utils/formatters';
import { pnlColor } from '../utils/pnlColors';

export default function TickerPnL() {
  const [data, setData] = useState<PositionListResponse | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    positionsApi
      .list()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-text-muted py-8 text-center">Loading positions...</div>;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-text-primary">Ticker P&L</h1>

      {/* Summary cards */}
      {data && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-3">
            <p className="text-xs text-text-muted">Total Realized</p>
            <p className="text-lg font-bold font-mono mt-1" style={{ color: pnlColor(data.total_realized) }}>
              {formatPnl(data.total_realized)}
            </p>
          </div>
          <div className="card p-3">
            <p className="text-xs text-text-muted">Total Unrealized</p>
            <p className="text-lg font-bold font-mono mt-1" style={{ color: pnlColor(data.total_unrealized) }}>
              {formatPnl(data.total_unrealized)}
            </p>
          </div>
          <div className="card p-3">
            <p className="text-xs text-text-muted">Net P&L</p>
            <p className="text-lg font-bold font-mono mt-1" style={{ color: pnlColor(data.total_net) }}>
              {formatPnl(data.total_net)}
            </p>
          </div>
        </div>
      )}

      {/* Position grid + detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: position cards */}
        <div className="lg:col-span-1 space-y-2 max-h-[70vh] overflow-y-auto pr-1">
          {data?.positions.map((pos) => (
            <div
              key={pos.id}
              className={`cursor-pointer rounded-lg transition-all ${
                selected === pos.ticker ? 'ring-1 ring-blue-500' : ''
              }`}
              onClick={() => setSelected(pos.ticker)}
            >
              <PositionCard position={pos} />
            </div>
          ))}
          {(!data || data.positions.length === 0) && (
            <p className="text-text-muted text-sm">No open positions</p>
          )}
        </div>

        {/* Right: detail view */}
        <div className="lg:col-span-2">
          {selected ? (
            <TickerDetail ticker={selected} />
          ) : (
            <div className="card p-8 text-center text-text-muted">
              Select a position to view details
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

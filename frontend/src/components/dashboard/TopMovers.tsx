/**
 * Top movers — best and worst performing tickers.
 */

import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { formatPnl } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import { positionsApi } from '../../api/positions';
import type { Position } from '../../types/position';

export default function TopMovers() {
  const [positions, setPositions] = useState<Position[]>([]);

  useEffect(() => {
    positionsApi.list().then((res) => setPositions(res.positions)).catch(() => {});
  }, []);

  const sorted = [...positions]
    .filter((p) => Number(p.net_pnl) !== 0)
    .sort((a, b) => Number(b.net_pnl) - Number(a.net_pnl));

  const best = sorted.slice(0, 5);
  const worst = sorted.slice(-5).reverse();

  return (
    <div className="card">
      <h3 className="text-lg font-bold text-text-primary mb-4">Top Movers</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Best performers */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={16} className="text-green" />
            <span className="text-sm font-medium text-green">Best Performing</span>
          </div>
          {best.length === 0 ? (
            <p className="text-text-muted text-sm">No positive positions</p>
          ) : (
            <div className="space-y-2">
              {best.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-1.5">
                  <div>
                    <span className="font-mono font-bold text-sm">{p.ticker}</span>
                    <span className="text-xs text-text-muted ml-2">{p.asset_type}</span>
                  </div>
                  <span className="font-mono text-sm" style={{ color: pnlColor(Number(p.net_pnl)) }}>
                    {formatPnl(Number(p.net_pnl))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Worst performers */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown size={16} className="text-red" />
            <span className="text-sm font-medium text-red">Worst Performing</span>
          </div>
          {worst.length === 0 ? (
            <p className="text-text-muted text-sm">No negative positions</p>
          ) : (
            <div className="space-y-2">
              {worst.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-1.5">
                  <div>
                    <span className="font-mono font-bold text-sm">{p.ticker}</span>
                    <span className="text-xs text-text-muted ml-2">{p.asset_type}</span>
                  </div>
                  <span className="font-mono text-sm" style={{ color: pnlColor(Number(p.net_pnl)) }}>
                    {formatPnl(Number(p.net_pnl))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

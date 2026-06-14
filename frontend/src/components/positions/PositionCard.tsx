/**
 * PositionCard — compact card displaying a single position.
 */

import React from 'react';
import { formatCurrency, formatPnl } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import type { Position } from '../../types/position';

interface PositionCardProps {
  position: Position;
  onClick?: () => void;
}

export default function PositionCard({ position, onClick }: PositionCardProps) {
  const netPnl = Number(position.net_pnl);

  return (
    <div
      className="card hover:border-blue/30 transition-colors cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-mono font-bold text-lg text-text-primary">{position.ticker}</h4>
          <span className="text-xs text-text-muted">{position.asset_type}</span>
        </div>
        <span
          className="text-lg font-mono font-bold"
          style={{ color: pnlColor(netPnl) }}
        >
          {formatPnl(netPnl)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-text-muted text-xs">Quantity</p>
          <p className="font-mono">{Number(position.total_quantity)}</p>
        </div>
        <div>
          <p className="text-text-muted text-xs">Avg Entry</p>
          <p className="font-mono">{formatCurrency(Number(position.avg_entry_price))}</p>
        </div>
        <div>
          <p className="text-text-muted text-xs">Current</p>
          <p className="font-mono">
            {position.current_price ? formatCurrency(Number(position.current_price)) : '--'}
          </p>
        </div>
        <div>
          <p className="text-text-muted text-xs">Realized</p>
          <p
            className="font-mono"
            style={{ color: pnlColor(Number(position.realized_pnl)) }}
          >
            {formatPnl(Number(position.realized_pnl))}
          </p>
        </div>
      </div>

      {Number(position.total_premium_collected) > 0 && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-text-muted text-xs">Premium Collected</p>
          <p className="font-mono text-green text-sm">
            {formatCurrency(Number(position.total_premium_collected))}
          </p>
        </div>
      )}
    </div>
  );
}

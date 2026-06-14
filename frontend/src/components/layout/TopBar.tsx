/**
 * TopBar — shows portfolio value, net P&L summary.
 */

import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Activity } from 'lucide-react';
import { dashboardApi } from '../../api/dashboard';
import { formatCurrency, formatPnl } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import type { DashboardSummary } from '../../types/report';

export default function TopBar() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    dashboardApi.getSummary().then(setSummary).catch(() => {});
  }, []);

  return (
    <header className="bg-surface border-b border-border px-6 py-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-6">
          {/* Portfolio Value */}
          <div className="flex items-center gap-2">
            <DollarSign size={16} className="text-blue" />
            <div>
              <p className="text-xs text-text-muted uppercase tracking-wide">Portfolio</p>
              <p className="text-lg font-mono font-bold text-text-primary">
                {summary ? formatCurrency(Number(summary.total_portfolio_value)) : '--'}
              </p>
            </div>
          </div>

          {/* Net P&L */}
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-text-secondary" />
            <div>
              <p className="text-xs text-text-muted uppercase tracking-wide">Net P&L</p>
              <p
                className="text-lg font-mono font-bold"
                style={{ color: summary ? pnlColor(Number(summary.total_net_pnl)) : '#a4b0be' }}
              >
                {summary ? formatPnl(Number(summary.total_net_pnl)) : '--'}
              </p>
            </div>
          </div>

          {/* Win Rate */}
          <div className="hidden md:flex items-center gap-2">
            <TrendingUp size={16} className="text-green" />
            <div>
              <p className="text-xs text-text-muted uppercase tracking-wide">Win Rate</p>
              <p className="text-lg font-mono font-bold text-text-primary">
                {summary ? `${Number(summary.win_rate).toFixed(1)}%` : '--'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

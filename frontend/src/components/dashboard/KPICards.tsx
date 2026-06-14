/**
 * KPI cards — Total Value, Realized P&L, Unrealized P&L, Win Rate.
 */

import React from 'react';
import { DollarSign, TrendingUp, TrendingDown, Target, Award, AlertTriangle } from 'lucide-react';
import { formatCurrency, formatPnl, formatPercent } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import type { DashboardSummary } from '../../types/report';

interface KPICardsProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

export default function KPICards({ summary, loading }: KPICardsProps) {
  if (loading || !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-4 bg-border rounded w-24 mb-3" />
            <div className="h-8 bg-border rounded w-32" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Portfolio Value',
      value: formatCurrency(Number(summary.total_portfolio_value)),
      icon: DollarSign,
      color: '#1e90ff',
    },
    {
      label: 'Realized P&L',
      value: formatPnl(Number(summary.total_realized_pnl)),
      icon: Number(summary.total_realized_pnl) >= 0 ? TrendingUp : TrendingDown,
      color: pnlColor(Number(summary.total_realized_pnl)),
    },
    {
      label: 'Unrealized P&L',
      value: formatPnl(Number(summary.total_unrealized_pnl)),
      icon: Number(summary.total_unrealized_pnl) >= 0 ? TrendingUp : TrendingDown,
      color: pnlColor(Number(summary.total_unrealized_pnl)),
    },
    {
      label: 'Win Rate',
      value: `${Number(summary.win_rate).toFixed(1)}%`,
      icon: Target,
      color: Number(summary.win_rate) >= 50 ? '#00d26a' : '#ff4757',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <div key={i} className="card hover:border-blue/30 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-text-secondary">{card.label}</p>
              <Icon size={18} style={{ color: card.color }} />
            </div>
            <p className="text-2xl font-mono font-bold" style={{ color: card.color }}>
              {card.value}
            </p>
          </div>
        );
      })}

      {/* Additional mini KPIs */}
      <div className="card sm:col-span-2 lg:col-span-4 grid grid-cols-2 md:grid-cols-5 gap-4">
        <div>
          <p className="text-xs text-text-muted uppercase mb-1">Open Positions</p>
          <p className="text-lg font-mono font-bold">{summary.open_positions}</p>
        </div>
        <div>
          <p className="text-xs text-text-muted uppercase mb-1">Total Trades</p>
          <p className="text-lg font-mono font-bold">{summary.total_trades}</p>
        </div>
        <div>
          <p className="text-xs text-text-muted uppercase mb-1">Premium Collected</p>
          <p className="text-lg font-mono font-bold text-green">
            {formatCurrency(Number(summary.total_premium_collected))}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-muted uppercase mb-1">Total Fees</p>
          <p className="text-lg font-mono font-bold text-red">
            {formatCurrency(Number(summary.total_fees))}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-muted uppercase mb-1">Net P&L</p>
          <p
            className="text-lg font-mono font-bold"
            style={{ color: pnlColor(Number(summary.total_net_pnl)) }}
          >
            {formatPnl(Number(summary.total_net_pnl))}
          </p>
        </div>
      </div>
    </div>
  );
}

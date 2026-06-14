/**
 * PnLChart — Recharts LineChart showing P&L over time.
 */

import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { dashboardApi } from '../../api/dashboard';
import type { PnlChartPoint } from '../../types/report';

const RANGES = ['1W', '1M', '3M', '1Y', 'ALL'] as const;

export default function PnLChart() {
  const [data, setData] = useState<PnlChartPoint[]>([]);
  const [range, setRange] = useState<string>('1M');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    dashboardApi
      .getPnlChart(range)
      .then((res) => setData(res.data))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [range]);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-text-primary">P&L Over Time</h3>
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                range === r
                  ? 'bg-blue text-white'
                  : 'bg-background text-text-secondary hover:bg-surface-hover'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-text-muted">Loading...</div>
      ) : data.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-text-muted">
          No P&L data available. Start adding trades!
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2b35" />
            <XAxis
              dataKey="date"
              stroke="#6b7280"
              fontSize={11}
              tickFormatter={(v) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            />
            <YAxis
              stroke="#6b7280"
              fontSize={11}
              tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1a1b23',
                border: '1px solid #2a2b35',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: number, name: string) => [
                `$${value.toFixed(2)}`,
                name.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
              ]}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px' }}
              formatter={(value: string) => value.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
            />
            <Line type="monotone" dataKey="net_pnl" stroke="#1e90ff" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="realized_pnl" stroke="#00d26a" strokeWidth={1.5} dot={false} />
            <Line type="monotone" dataKey="unrealized_pnl" stroke="#ff4757" strokeWidth={1.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

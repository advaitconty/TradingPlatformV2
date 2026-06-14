/**
 * MonthlyReport — net P&L per month, bar chart + table.
 */

import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { reportsApi } from '../../api/reports';
import { formatCurrency, formatPnl } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import type { MonthlyReport as MonthlyReportType } from '../../types/report';

export default function MonthlyReport() {
  const [report, setReport] = useState<MonthlyReportType | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    reportsApi.monthly(year).then(setReport).catch(() => setReport(null)).finally(() => setLoading(false));
  }, [year]);

  if (loading) return <div className="text-text-muted py-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <h3 className="text-lg font-bold text-text-primary">Monthly P&L</h3>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="input-field w-28 text-sm"
        >
          {[2023, 2024, 2025, 2026].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {report && report.rows.length > 0 ? (
        <>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={report.rows} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2b35" />
              <XAxis dataKey="month" stroke="#6b7280" fontSize={11} />
              <YAxis stroke="#6b7280" fontSize={11} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1b23', border: '1px solid #2a2b35', borderRadius: '8px' }}
                formatter={(v: number) => [formatCurrency(v), 'Net P&L']}
              />
              <Bar dataKey="net_pnl" radius={[4, 4, 0, 0]}>
                {report.rows.map((row, i) => (
                  <Cell key={i} fill={pnlColor(Number(row.net_pnl))} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Month</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Realized</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Net P&L</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Trades</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Premium</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.rows.map((row) => (
                  <tr key={row.month} className="hover:bg-surface-hover">
                    <td className="px-3 py-2 font-medium">{row.month}</td>
                    <td className="px-3 py-2 text-right font-mono" style={{ color: pnlColor(Number(row.realized_pnl)) }}>
                      {formatPnl(Number(row.realized_pnl))}
                    </td>
                    <td className="px-3 py-2 text-right font-mono" style={{ color: pnlColor(Number(row.net_pnl)) }}>
                      {formatPnl(Number(row.net_pnl))}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{row.total_trades}</td>
                    <td className="px-3 py-2 text-right font-mono text-green">
                      {formatCurrency(Number(row.premium_collected))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="text-text-muted">No data for {year}</p>
      )}
    </div>
  );
}

/**
 * StrategyReport — which strategy earns the most.
 */

import React, { useEffect, useState } from 'react';
import { reportsApi } from '../../api/reports';
import { formatCurrency, formatPnl } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import type { StrategyReport as StrategyReportType } from '../../types/report';

export default function StrategyReport() {
  const [report, setReport] = useState<StrategyReportType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsApi.strategy().then(setReport).catch(() => setReport(null)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-text-muted py-4">Loading...</div>;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-text-primary">Strategy Performance</h3>

      {report && report.rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr>
                <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Strategy</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Trades</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Realized P&L</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Win Rate</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Avg Return</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {report.rows.map((row) => (
                <tr key={row.strategy} className="hover:bg-surface-hover">
                  <td className="px-3 py-2 font-medium">{row.strategy}</td>
                  <td className="px-3 py-2 text-right font-mono">{row.total_trades}</td>
                  <td className="px-3 py-2 text-right font-mono" style={{ color: pnlColor(Number(row.realized_pnl)) }}>
                    {formatPnl(Number(row.realized_pnl))}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">{Number(row.win_rate).toFixed(1)}%</td>
                  <td className="px-3 py-2 text-right font-mono" style={{ color: pnlColor(Number(row.avg_return)) }}>
                    {formatCurrency(Number(row.avg_return))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-text-muted">No strategy data available</p>
      )}
    </div>
  );
}

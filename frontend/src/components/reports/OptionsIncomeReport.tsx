/**
 * OptionsIncomeReport — premium collected per month.
 */

import React, { useEffect, useState } from 'react';
import { reportsApi } from '../../api/reports';
import { formatCurrency, formatPnl } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import type { OptionsIncomeReport as OptionsIncomeType } from '../../types/report';

export default function OptionsIncomeReport() {
  const [report, setReport] = useState<OptionsIncomeType | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    reportsApi.optionsIncome(year).then(setReport).catch(() => setReport(null)).finally(() => setLoading(false));
  }, [year]);

  if (loading) return <div className="text-text-muted py-4">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <h3 className="text-lg font-bold text-text-primary">Options Income</h3>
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

      {report && report.total_net_premium !== undefined && (
        <div className="p-4 bg-background rounded-lg">
          <span className="text-text-muted text-sm">Total Net Premium: </span>
          <span className="font-mono font-bold text-green text-lg">
            {formatCurrency(Number(report.total_net_premium))}
          </span>
        </div>
      )}

      {report && report.rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr>
                <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Month</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Collected</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Paid</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Net</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Sold</th>
                <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Closed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {report.rows.map((row) => (
                <tr key={row.month} className="hover:bg-surface-hover">
                  <td className="px-3 py-2 font-medium">{row.month}</td>
                  <td className="px-3 py-2 text-right font-mono text-green">
                    {formatCurrency(Number(row.premium_collected))}
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-red">
                    {formatCurrency(Number(row.premium_paid))}
                  </td>
                  <td className="px-3 py-2 text-right font-mono" style={{ color: pnlColor(Number(row.net_premium)) }}>
                    {formatPnl(Number(row.net_premium))}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">{row.contracts_sold}</td>
                  <td className="px-3 py-2 text-right font-mono">{row.contracts_closed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-text-muted">No options income data for {year}</p>
      )}
    </div>
  );
}

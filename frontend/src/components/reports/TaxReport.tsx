/**
 * TaxReport — realized gains/losses with short-term vs long-term breakdown.
 */

import React, { useEffect, useState } from 'react';
import { reportsApi } from '../../api/reports';
import { formatCurrency, formatPnl } from '../../utils/formatters';
import { pnlColor } from '../../utils/pnlColors';
import type { TaxReport as TaxReportType } from '../../types/report';

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

export default function TaxReport() {
  const [fy, setFy] = useState(currentYear);
  const [report, setReport] = useState<TaxReportType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fyStart = `${fy}-04-01`;
    const fyEnd = `${fy + 1}-03-31`;
    reportsApi.tax(fyStart, fyEnd).then(setReport).catch(() => setReport(null)).finally(() => setLoading(false));
  }, [fy]);

  if (loading) return <div className="text-text-muted py-4">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-text-primary">Tax Report</h3>

        <select
          value={fy}
          onChange={(e) => setFy(Number(e.target.value))}
          className="input-field w-auto"
        >
          {years.map((y) => (
            <option key={y} value={y}>FY {y}</option>
          ))}
        </select>
      </div>

      {report && report.rows.length > 0 ? (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SummaryCard label="Short-Term Gains" value={report.total_short_term} />
            <SummaryCard label="Long-Term Gains" value={report.total_long_term} />
            <SummaryCard label="Total Fees" value={report.total_fees} />
            <SummaryCard label="Total Trades" value={null} count={report.rows.length} />
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr>
                  <th className="px-3 py-2 text-left text-xs text-text-muted uppercase">Ticker</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Date</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Qty</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Entry</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Exit</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">P&L</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Fees</th>
                  <th className="px-3 py-2 text-right text-xs text-text-muted uppercase">Holding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.rows.map((row, i) => (
                  <tr key={i} className="hover:bg-surface-hover">
                    <td className="px-3 py-2 font-medium">{row.ticker}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs">{row.trade_date}</td>
                    <td className="px-3 py-2 text-right font-mono">{row.quantity}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatCurrency(row.entry_price)}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatCurrency(row.exit_price)}</td>
                    <td className="px-3 py-2 text-right font-mono" style={{ color: pnlColor(row.realized_pnl) }}>
                      {formatPnl(row.realized_pnl)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{formatCurrency(row.fees)}</td>
                    <td className="px-3 py-2 text-right text-xs">
                      <span className={row.holding_period === 'long_term' ? 'text-green-400' : 'text-yellow-400'}>
                        {row.holding_period === 'long_term' ? 'Long' : 'Short'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="text-text-muted">No tax data for FY {fy}</p>
      )}
    </div>
  );
}

function SummaryCard({ label, value, count }: { label: string; value?: number | null; count?: number }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-text-muted">{label}</p>
      {value != null ? (
        <p className="text-lg font-bold font-mono mt-1" style={{ color: pnlColor(value) }}>
          {formatPnl(value)}
        </p>
      ) : (
        <p className="text-lg font-bold font-mono mt-1">{count ?? 0}</p>
      )}
    </div>
  );
}

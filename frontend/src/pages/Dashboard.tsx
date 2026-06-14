/**
 * Dashboard page — portfolio overview with KPI cards, P&L chart, asset breakdown, top movers.
 */

import React, { useEffect, useState } from 'react';
import { dashboardApi } from '../api/dashboard';
import type { DashboardSummary, PnlChartResponse } from '../types/report';
import KPICards from '../components/dashboard/KPICards';
import PnLChart from '../components/dashboard/PnLChart';
import AssetBreakdown from '../components/dashboard/AssetBreakdown';
import TopMovers from '../components/dashboard/TopMovers';

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [chart, setChart] = useState<PnlChartResponse | null>(null);
  const [range, setRange] = useState('1M');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardApi.getSummary(),
      dashboardApi.getPnlChart(range),
    ])
      .then(([s, c]) => {
        setSummary(s);
        setChart(c);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    dashboardApi.getPnlChart(range).then(setChart).catch(() => {});
  }, [range]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-text-muted">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-text-primary">Dashboard</h1>

      {/* KPI row */}
      {summary && <KPICards summary={summary} />}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          {chart && <PnLChart data={chart.data} range={range} onRangeChange={setRange} />}
        </div>
        <div>
          <AssetBreakdown />
        </div>
      </div>

      {/* Top movers */}
      <TopMovers />
    </div>
  );
}

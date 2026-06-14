/**
 * Reports page — tab-based navigation between report types.
 */

import React, { useState } from 'react';
import MonthlyReport from '../components/reports/MonthlyReport';
import OptionsIncomeReport from '../components/reports/OptionsIncomeReport';
import StrategyReport from '../components/reports/StrategyReport';
import TaxReport from '../components/reports/TaxReport';

const TABS = [
  { id: 'monthly', label: 'Monthly P&L' },
  { id: 'options', label: 'Options Income' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'tax', label: 'Tax' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function Reports() {
  const [tab, setTab] = useState<TabId>('monthly');

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-text-primary">Reports</h1>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t.id
                ? 'text-blue-400 border-blue-400'
                : 'text-text-muted border-transparent hover:text-text-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="card p-4">
        {tab === 'monthly' && <MonthlyReport />}
        {tab === 'options' && <OptionsIncomeReport />}
        {tab === 'strategy' && <StrategyReport />}
        {tab === 'tax' && <TaxReport />}
      </div>
    </div>
  );
}

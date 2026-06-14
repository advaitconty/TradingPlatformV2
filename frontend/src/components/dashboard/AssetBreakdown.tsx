/**
 * Asset breakdown pie chart — stocks vs options vs futures vs ETF.
 */

import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { positionsApi } from '../../api/positions';
import type { Position } from '../../types/position';

const COLORS: Record<string, string> = {
  STOCK: '#1e90ff',
  CALL: '#00d26a',
  PUT: '#ff4757',
  ETF: '#a4b0be',
  FUTURE: '#ffa502',
};

export default function AssetBreakdown() {
  const [positions, setPositions] = useState<Position[]>([]);

  useEffect(() => {
    positionsApi.list().then((res) => setPositions(res.positions)).catch(() => {});
  }, []);

  // Group by asset_type and sum total value
  const grouped: Record<string, number> = {};
  positions.forEach((p) => {
    const value = Math.abs(Number(p.avg_entry_price) * Number(p.total_quantity));
    grouped[p.asset_type] = (grouped[p.asset_type] || 0) + value;
  });

  const data = Object.entries(grouped).map(([name, value]) => ({ name, value }));

  if (data.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-bold text-text-primary mb-4">Asset Breakdown</h3>
        <div className="h-48 flex items-center justify-center text-text-muted">No positions</div>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-lg font-bold text-text-primary mb-4">Asset Breakdown</h3>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#a4b0be'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#1a1b23',
              border: '1px solid #2a2b35',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            formatter={(value: number) => [`$${value.toFixed(2)}`, 'Value']}
          />
          <Legend
            wrapperStyle={{ fontSize: '12px' }}
            formatter={(value: string) => <span style={{ color: '#e4e5ea' }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

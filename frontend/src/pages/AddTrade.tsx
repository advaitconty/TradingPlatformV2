/**
 * Add Trade page — wraps the TradeForm component.
 */

import React, { useState } from 'react';
import TradeForm from '../components/forms/TradeForm';
import { useNavigate } from 'react-router-dom';
import { tradesApi } from '../api/trades';
import type { TradeFormData } from '../hooks/useTradeForm';

export default function AddTrade() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (data: TradeFormData) => {
    setLoading(true);
    try {
      await tradesApi.create({
        ticker: data.ticker,
        trade_type: data.trade_type,
        asset_type: data.asset_type,
        quantity: Number(data.quantity),
        entry_price: Number(data.entry_price),
        trade_date: new Date(data.trade_date).toISOString(),
        fees: data.fees ? Number(data.fees) : 0,
        premium_collected: data.premium_collected ? Number(data.premium_collected) : 0,
        notes: data.notes || undefined,
        strategy: data.strategy || undefined,
        strike_price: data.strike_price ? Number(data.strike_price) : undefined,
        expiry_date: data.expiry_date || undefined,
        exit_price: data.exit_price ? Number(data.exit_price) : undefined,
      });
      navigate('/history');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-text-primary">Add Trade</h1>
      <div className="card p-6">
        <TradeForm onSubmit={handleSubmit} submitLabel="Add Trade" loading={loading} />
      </div>
    </div>
  );
}

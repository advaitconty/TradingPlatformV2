/**
 * TradeForm — full trade entry form with React Hook Form + Zod validation.
 */

import React from 'react';
import { useTradeForm, type TradeFormData } from '../../hooks/useTradeForm';
import { cn } from '../../utils/cn';

interface TradeFormProps {
  onSubmit: (data: TradeFormData) => Promise<void>;
  defaultValues?: Partial<TradeFormData>;
  submitLabel?: string;
  loading?: boolean;
}

const TRADE_TYPES = [
  { value: 'BUY', label: 'Buy' },
  { value: 'SELL', label: 'Sell' },
  { value: 'BUY_TO_OPEN', label: 'Buy to Open' },
  { value: 'SELL_TO_OPEN', label: 'Sell to Open' },
  { value: 'BUY_TO_CLOSE', label: 'Buy to Close' },
  { value: 'SELL_TO_CLOSE', label: 'Sell to Close' },
];

const ASSET_TYPES = [
  { value: 'STOCK', label: 'Stock' },
  { value: 'ETF', label: 'ETF' },
  { value: 'CALL', label: 'Call Option' },
  { value: 'PUT', label: 'Put Option' },
  { value: 'FUTURE', label: 'Future' },
];

const STRATEGIES = [
  'Covered Call',
  'Cash Secured Put',
  'Iron Condor',
  'Vertical Spread',
  'Straddle',
  'Strangle',
  'Wheel Strategy',
  'Naked Put',
  'Naked Call',
  'Long Stock',
  'Short Stock',
  'Other',
];

export default function TradeForm({ onSubmit, defaultValues, submitLabel = 'Add Trade', loading }: TradeFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useTradeForm(defaultValues);

  const tradeType = watch('trade_type');
  const assetType = watch('asset_type');
  const isOption = assetType === 'CALL' || assetType === 'PUT';

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Ticker */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Ticker *</label>
          <input
            {...register('ticker')}
            placeholder="AAPL"
            className={cn('input-field uppercase', errors.ticker && 'border-red')}
          />
          {errors.ticker && <p className="text-red text-xs mt-1">{errors.ticker.message}</p>}
        </div>

        {/* Trade Date */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Trade Date *</label>
          <input
            {...register('trade_date')}
            type="datetime-local"
            className={cn('input-field', errors.trade_date && 'border-red')}
          />
          {errors.trade_date && <p className="text-red text-xs mt-1">{errors.trade_date.message}</p>}
        </div>

        {/* Trade Type */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Trade Type *</label>
          <select {...register('trade_type')} className="input-field">
            {TRADE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        {/* Asset Type */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Asset Type *</label>
          <select {...register('asset_type')} className="input-field">
            {ASSET_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Quantity *</label>
          <input
            {...register('quantity')}
            type="number"
            step="any"
            min="0.000001"
            placeholder="100"
            className={cn('input-field font-mono', errors.quantity && 'border-red')}
          />
          {errors.quantity && <p className="text-red text-xs mt-1">{errors.quantity.message}</p>}
        </div>

        {/* Entry Price */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Entry Price *</label>
          <input
            {...register('entry_price')}
            type="number"
            step="any"
            min="0"
            placeholder="150.25"
            className={cn('input-field font-mono', errors.entry_price && 'border-red')}
          />
          {errors.entry_price && <p className="text-red text-xs mt-1">{errors.entry_price.message}</p>}
        </div>

        {/* Exit Price (optional) */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Exit Price</label>
          <input
            {...register('exit_price')}
            type="number"
            step="any"
            min="0"
            placeholder="--"
            className="input-field font-mono"
          />
        </div>

        {/* Option fields */}
        {isOption && (
          <>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Strike Price</label>
              <input
                {...register('strike_price')}
                type="number"
                step="any"
                min="0"
                placeholder="155.00"
                className="input-field font-mono"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Expiry Date</label>
              <input
                {...register('expiry_date')}
                type="date"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Premium Collected</label>
              <input
                {...register('premium_collected')}
                type="number"
                step="any"
                min="0"
                placeholder="2.50"
                className={cn('input-field font-mono', errors.premium_collected && 'border-red')}
              />
              {errors.premium_collected && (
                <p className="text-red text-xs mt-1">{errors.premium_collected.message}</p>
              )}
            </div>
          </>
        )}

        {/* Fees */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Fees</label>
          <input
            {...register('fees')}
            type="number"
            step="any"
            min="0"
            placeholder="0.65"
            className="input-field font-mono"
          />
        </div>

        {/* Strategy */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Strategy</label>
          <select {...register('strategy')} className="input-field">
            <option value="">Select strategy...</option>
            {STRATEGIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
        <textarea
          {...register('notes')}
          rows={3}
          placeholder="Add any notes about this trade..."
          className="input-field resize-none"
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={loading}
        className="btn-primary w-full md:w-auto disabled:opacity-50"
      >
        {loading ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}

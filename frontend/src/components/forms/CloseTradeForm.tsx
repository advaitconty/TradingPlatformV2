/**
 * CloseTradeForm — modal form for closing a trade with exit price.
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import type { Trade } from '../../types/trade';

const closeSchema = z.object({
  exit_price: z.coerce.number().min(0, 'Exit price must be ≥ 0'),
  fees: z.coerce.number().min(0).default(0),
  notes: z.string().optional(),
});

type CloseFormData = z.infer<typeof closeSchema>;

interface CloseTradeFormProps {
  trade: Trade;
  onClose: () => void;
  onSubmit: (data: { exit_price: number; fees: number; notes?: string }) => Promise<void>;
}

export default function CloseTradeForm({ trade, onClose, onSubmit }: CloseTradeFormProps) {
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CloseFormData>({
    resolver: zodResolver(closeSchema),
    defaultValues: { exit_price: undefined, fees: 0, notes: '' },
  });

  const handleClose = async (data: CloseFormData) => {
    setLoading(true);
    try {
      await onSubmit(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface border border-border rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-text-primary">
            Close Trade — {trade.ticker}
          </h3>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">
            <X size={20} />
          </button>
        </div>

        <div className="mb-4 p-3 bg-background rounded-lg text-sm">
          <div className="flex justify-between mb-1">
            <span className="text-text-secondary">Type:</span>
            <span className="font-mono">{trade.trade_type}</span>
          </div>
          <div className="flex justify-between mb-1">
            <span className="text-text-secondary">Qty:</span>
            <span className="font-mono">{trade.quantity}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Entry:</span>
            <span className="font-mono">${Number(trade.entry_price).toFixed(2)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(handleClose)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Exit Price *</label>
            <input
              {...register('exit_price')}
              type="number"
              step="any"
              min="0"
              placeholder="155.00"
              className={cn('input-field font-mono', errors.exit_price && 'border-red')}
              autoFocus
            />
            {errors.exit_price && <p className="text-red text-xs mt-1">{errors.exit_price.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Additional Fees</label>
            <input
              {...register('fees')}
              type="number"
              step="any"
              min="0"
              className="input-field font-mono"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
            <textarea
              {...register('notes')}
              rows={2}
              className="input-field resize-none"
            />
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 disabled:opacity-50">
              {loading ? 'Closing...' : 'Close Trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

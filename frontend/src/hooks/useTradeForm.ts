/**
 * Custom hook for trade form logic with React Hook Form + Zod validation.
 */

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const tradeSchema = z.object({
  ticker: z.string().min(1, 'Ticker is required').max(20).transform((v) => v.toUpperCase()),
  trade_date: z.string().min(1, 'Trade date is required'),
  trade_type: z.enum(['BUY', 'SELL', 'SELL_TO_OPEN', 'BUY_TO_CLOSE', 'BUY_TO_OPEN', 'SELL_TO_CLOSE']),
  asset_type: z.enum(['STOCK', 'CALL', 'PUT', 'FUTURE', 'ETF']),
  quantity: z.coerce.number().positive('Quantity must be > 0'),
  entry_price: z.coerce.number().min(0, 'Price must be ≥ 0'),
  exit_price: z.coerce.number().min(0).optional().or(z.literal('')),
  strike_price: z.coerce.number().min(0).optional().or(z.literal('')),
  expiry_date: z.string().optional().or(z.literal('')),
  premium_collected: z.coerce.number().min(0).default(0),
  fees: z.coerce.number().min(0).default(0),
  strategy: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
}).refine((data) => {
  // Premium must be > 0 for SELL_TO_OPEN
  if (data.trade_type === 'SELL_TO_OPEN' && (!data.premium_collected || data.premium_collected <= 0)) {
    return false;
  }
  return true;
}, {
  message: 'Premium collected must be > 0 for SELL_TO_OPEN trades',
  path: ['premium_collected'],
});

export type TradeFormData = z.infer<typeof tradeSchema>;

export function useTradeForm(defaultValues?: Partial<TradeFormData>) {
  return useForm<TradeFormData>({
    resolver: zodResolver(tradeSchema),
    defaultValues: {
      ticker: '',
      trade_date: new Date().toISOString().slice(0, 16),
      trade_type: 'BUY',
      asset_type: 'STOCK',
      quantity: undefined,
      entry_price: undefined,
      exit_price: '',
      strike_price: '',
      expiry_date: '',
      premium_collected: 0,
      fees: 0,
      strategy: '',
      notes: '',
      ...defaultValues,
    },
  });
}

export { tradeSchema };

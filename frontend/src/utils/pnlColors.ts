/**
 * P&L color utility — returns appropriate CSS class or color based on value.
 */

export function pnlColorClass(value: number): string {
  if (value > 0) return 'pnl-positive';
  if (value < 0) return 'pnl-negative';
  return 'pnl-neutral';
}

export function pnlColor(value: number): string {
  if (value > 0) return '#00d26a';
  if (value < 0) return '#ff4757';
  return '#a4b0be';
}

export function statusColor(status: string): string {
  switch (status) {
    case 'OPEN':
      return '#1e90ff';
    case 'CLOSED':
      return '#00d26a';
    case 'EXPIRED':
      return '#a4b0be';
    case 'EXERCISED':
      return '#ff4757';
    default:
      return '#a4b0be';
  }
}

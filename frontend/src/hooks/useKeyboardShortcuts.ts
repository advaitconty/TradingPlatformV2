/**
 * Global keyboard shortcuts hook.
 * D = Dashboard, N = New Trade, H = History, T = Ticker P&L, R = Reports
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const SHORTCUTS: Record<string, string> = {
  d: '/',
  n: '/add-trade',
  h: '/history',
  t: '/ticker-pnl',
  r: '/reports',
};

export function useKeyboardShortcuts() {
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Skip if user is typing in an input, textarea, select, or contenteditable
      const tag = (e.target as HTMLElement).tagName.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;
      if ((e.target as HTMLElement).isContentEditable) return;

      // Skip if modifier keys are held
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const route = SHORTCUTS[e.key.toLowerCase()];
      if (route) {
        e.preventDefault();
        navigate(route);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate]);
}

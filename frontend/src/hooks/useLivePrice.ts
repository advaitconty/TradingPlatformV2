/**
 * Hook for live price polling — refreshes unrealized P&L.
 */

import { useState, useEffect, useRef } from 'react';
import { positionsApi } from '../api/positions';
import type { PositionListResponse } from '../types/position';

export function useLivePositions(intervalMs = 60000) {
  const [data, setData] = useState<PositionListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  const fetchPositions = async () => {
    try {
      const result = await positionsApi.list();
      setData(result);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch positions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPositions();
    intervalRef.current = setInterval(fetchPositions, intervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [intervalMs]);

  return { data, loading, error, refetch: fetchPositions };
}

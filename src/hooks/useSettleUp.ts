import { useCallback, useEffect, useState } from "react";
import { invalidateOfflineCache } from "../services/apiClient";
import { tripService } from "../services/tripService";
import type { SettleUpResponse } from "../types/trip";

export interface SettleUpViewModel {
  data: SettleUpResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  invalidateAndRefresh: () => Promise<void>;
}

export function useSettleUp(
  tripId: string | null,
  enabled = true,
): SettleUpViewModel {
  const [data, setData] = useState<SettleUpResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled || !tripId) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await tripService.getSettleUp(tripId);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load settle-up");
    } finally {
      setLoading(false);
    }
  }, [enabled, tripId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const invalidateAndRefresh = useCallback(async () => {
    if (!tripId) return;
    await invalidateOfflineCache(
      `/api/v1/trips/${encodeURIComponent(tripId)}/settle-up`,
    );
    await refresh();
  }, [tripId, refresh]);

  return {
    data,
    loading,
    error,
    refresh,
    invalidateAndRefresh,
  };
}

import { useCallback, useEffect, useRef, useState } from "react";
import { invalidateOfflineCache } from "../services/apiClient";
import {
  isRealtimeErrorStatus,
  subscribeTripRealtime,
  type TripChannelStatus,
  type TripRealtimeStatus,
} from "../services/tripRealtime";
import { tripService } from "../services/tripService";
import { isTempId } from "../utils/offlineQueueEngine";
import { useNetworkStatus } from "./useNetworkStatus";
import type {
  TripDetail,
  TripMember,
  TripTotals,
  UpsertTripRequest,
} from "../types/trip";

export const TRIP_POLL_INTERVAL_MS = 30_000;

export interface TripDetailViewModel {
  detail: TripDetail | null;
  members: TripMember[];
  totals: TripTotals;
  loading: boolean;
  error: string | null;
  realtimeStatus: TripRealtimeStatus;
  refresh: () => Promise<void>;
  updateTrip: (input: UpsertTripRequest) => Promise<boolean>;
  deleteTrip: () => Promise<boolean>;
}

const EMPTY_TOTALS: TripTotals = {
  spent_base: 0,
  income_base: 0,
  net_base: 0,
  txn_count: 0,
};

export function useTripDetail(
  tripId: string | null,
  enabled = true,
): TripDetailViewModel {
  const { isOnline } = useNetworkStatus();
  const [detail, setDetail] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channelStatus, setChannelStatus] =
    useState<TripChannelStatus>("JOINING");

  const refresh = useCallback(async () => {
    if (!enabled || !tripId) {
      setDetail(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await tripService.getTrip(tripId);
      setDetail(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load trip detail");
    } finally {
      setLoading(false);
    }
  }, [enabled, tripId]);

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Subscribe to trip_members + trip_transactions while TripDetailView is mounted and online.
  useEffect(() => {
    if (!enabled || !tripId || !isOnline || isTempId(tripId)) {
      setChannelStatus("CLOSED");
      return;
    }
    setChannelStatus("JOINING");
    const cachePrefix = `/api/v1/trips/${encodeURIComponent(tripId)}`;
    const handleChange = () => {
      void invalidateOfflineCache(cachePrefix).finally(() => {
        void refreshRef.current();
      });
    };
    return subscribeTripRealtime(tripId, {
      onTransactionsChange: handleChange,
      onMembersChange: handleChange,
      onStatus: setChannelStatus,
    });
  }, [enabled, tripId, isOnline]);

  // 30s polling fallback when channel errors/closes or device is offline.
  useEffect(() => {
    if (!enabled || !tripId || isTempId(tripId)) return;
    const needsPolling = !isOnline || isRealtimeErrorStatus(channelStatus);
    if (!needsPolling) return;

    const cachePrefix = `/api/v1/trips/${encodeURIComponent(tripId)}`;
    const timer = setInterval(() => {
      if (isOnline) {
        void invalidateOfflineCache(cachePrefix).finally(() => {
          void refreshRef.current();
        });
      } else {
        void refreshRef.current();
      }
    }, TRIP_POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [enabled, tripId, isOnline, channelStatus]);

  const realtimeStatus: TripRealtimeStatus =
    !isOnline || isTempId(tripId)
      ? "offline"
      : channelStatus === "SUBSCRIBED"
        ? "live"
        : "polling";

  const updateTrip = useCallback(
    async (input: UpsertTripRequest): Promise<boolean> => {
      if (!tripId) return false;
      setError(null);
      try {
        await tripService.updateTrip(tripId, input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to update trip");
        return false;
      }
    },
    [tripId, refresh],
  );

  const deleteTrip = useCallback(async (): Promise<boolean> => {
    if (!tripId) return false;
    setError(null);
    try {
      await tripService.deleteTrip(tripId);
      setDetail(null);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete trip");
      return false;
    }
  }, [tripId]);

  return {
    detail,
    members: detail?.members ?? [],
    totals: detail?.totals ?? EMPTY_TOTALS,
    loading,
    error,
    realtimeStatus,
    refresh,
    updateTrip,
    deleteTrip,
  };
}

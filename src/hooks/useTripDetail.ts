import { useCallback, useEffect, useState } from "react";
import { subscribeOfflineEntityInvalidated } from "../services/apiClient";
import type { TripRealtimeStatus } from "../services/tripRealtime";
import { tripService } from "../services/tripService";
import { getTodayISO } from "../utils/dateRange";
import {
  TRIP_POLL_INTERVAL_MS,
  useTripRealtimeSync,
} from "./useTripRealtimeSync";
import type {
  Trip,
  TripDetail,
  TripMember,
  TripTotals,
  UpsertTripRequest,
} from "../types/trip";

export { TRIP_POLL_INTERVAL_MS };

export function isTripEnded(
  trip: Partial<Pick<Trip, "is_ended" | "ended_at" | "end_date">> | null | undefined,
): boolean {
  if (!trip) return false;
  if (typeof trip.is_ended === "boolean") return trip.is_ended;
  if (Boolean(trip.ended_at)) return true;
  if (trip.end_date && trip.end_date < getTodayISO()) return true;
  return false;
}

export function isInviteActive(
  inv: {
    end_date?: string | null;
    ended_at?: string | null;
    is_ended?: boolean;
    is_active?: boolean;
  },
): boolean {
  return inv.is_active !== false && !isTripEnded(inv);
}

export interface TripDetailViewModel {
  detail: TripDetail | null;
  members: TripMember[];
  totals: TripTotals;
  isEnded: boolean;
  canAddTransactions: boolean;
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
  const [detail, setDetail] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!enabled || !tripId) return;
    return subscribeOfflineEntityInvalidated((entity, path) => {
      if (
        entity === "trips" &&
        (path.includes(`/trips/${tripId}`) ||
          path.includes(`/trips/${encodeURIComponent(tripId)}`))
      ) {
        void refresh();
      }
    });
  }, [enabled, tripId, refresh]);

  const realtimeStatus = useTripRealtimeSync({
    tripId,
    enabled,
    cachePrefix: tripId ? `/api/v1/trips/${encodeURIComponent(tripId)}` : "",
    listenTransactions: true,
    listenMembers: true,
    onRefresh: refresh,
  });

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

  const ended = isTripEnded(detail);
  const canAddTransactions = detail
    ? detail.is_active !== false &&
      (typeof detail.can_add_transactions === "boolean"
        ? detail.can_add_transactions && !ended
        : !ended)
    : false;

  return {
    detail,
    members: detail?.members ?? [],
    totals: detail?.totals ?? EMPTY_TOTALS,
    isEnded: ended,
    canAddTransactions,
    loading,
    error,
    realtimeStatus,
    refresh,
    updateTrip,
    deleteTrip,
  };
}

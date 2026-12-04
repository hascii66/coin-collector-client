import { useCallback, useEffect, useRef, useState } from "react";
import { invalidateOfflineCache } from "../services/apiClient";
import {
  isRealtimeErrorStatus,
  subscribeTripRealtime,
  type TripChannelStatus,
  type TripRealtimeStatus,
} from "../services/tripRealtime";
import { tripService } from "../services/tripService";
import { isValidISODate } from "../utils/dateRange";
import { isTempId } from "../utils/offlineQueueEngine";
import { useNetworkStatus } from "./useNetworkStatus";
import { TRIP_POLL_INTERVAL_MS } from "./useTripDetail";
import type {
  TripTransaction,
  UpsertTripTransactionRequest,
} from "../types/trip";

export interface TripTransactionsViewModel {
  items: TripTransaction[];
  from: string;
  to: string;
  loading: boolean;
  error: string | null;
  realtimeStatus: TripRealtimeStatus;
  setFrom: (v: string) => void;
  setTo: (v: string) => void;
  clearFilters: () => void;
  refresh: () => Promise<void>;
  createTransaction: (input: UpsertTripTransactionRequest) => Promise<boolean>;
  updateTransaction: (
    txnId: string,
    input: UpsertTripTransactionRequest,
  ) => Promise<boolean>;
  deleteTransaction: (txnId: string) => Promise<boolean>;
}

export function useTripTransactions(
  tripId: string | null,
  enabled = true,
  onMutated?: () => void,
): TripTransactionsViewModel {
  const { isOnline } = useNetworkStatus();
  const [items, setItems] = useState<TripTransaction[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channelStatus, setChannelStatus] =
    useState<TripChannelStatus>("JOINING");

  const refresh = useCallback(async () => {
    if (!enabled || !tripId) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const validFrom =
        from.trim() && isValidISODate(from.trim()) ? from.trim() : undefined;
      const validTo =
        to.trim() && isValidISODate(to.trim()) ? to.trim() : undefined;
      const list = await tripService.listTripTransactions(
        tripId,
        validFrom,
        validTo,
      );
      setItems(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load trip transactions",
      );
    } finally {
      setLoading(false);
    }
  }, [enabled, tripId, from, to]);

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!enabled || !tripId || !isOnline || isTempId(tripId)) {
      setChannelStatus("CLOSED");
      return;
    }
    setChannelStatus("JOINING");
    const cachePrefix = `/api/v1/trips/${encodeURIComponent(tripId)}/transactions`;
    const handleChange = () => {
      void invalidateOfflineCache(cachePrefix).finally(() => {
        void refreshRef.current();
      });
    };
    return subscribeTripRealtime(tripId, {
      onTransactionsChange: handleChange,
      onStatus: setChannelStatus,
    });
  }, [enabled, tripId, isOnline]);

  useEffect(() => {
    if (!enabled || !tripId || isTempId(tripId)) return;
    const needsPolling = !isOnline || isRealtimeErrorStatus(channelStatus);
    if (!needsPolling) return;

    const cachePrefix = `/api/v1/trips/${encodeURIComponent(tripId)}/transactions`;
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

  const clearFilters = useCallback(() => {
    setFrom("");
    setTo("");
  }, []);

  const createTransaction = useCallback(
    async (input: UpsertTripTransactionRequest): Promise<boolean> => {
      if (!tripId) return false;
      setError(null);
      try {
        await tripService.createTripTransaction(tripId, input);
        await refresh();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to create trip transaction",
        );
        return false;
      }
    },
    [tripId, refresh, onMutated],
  );

  const updateTransaction = useCallback(
    async (
      txnId: string,
      input: UpsertTripTransactionRequest,
    ): Promise<boolean> => {
      if (!tripId) return false;
      setError(null);
      try {
        await tripService.updateTripTransaction(tripId, txnId, input);
        await refresh();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to update trip transaction",
        );
        return false;
      }
    },
    [tripId, refresh, onMutated],
  );

  const deleteTransaction = useCallback(
    async (txnId: string): Promise<boolean> => {
      if (!tripId) return false;
      setError(null);
      try {
        await tripService.deleteTripTransaction(tripId, txnId);
        await refresh();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to delete trip transaction",
        );
        return false;
      }
    },
    [tripId, refresh, onMutated],
  );

  return {
    items,
    from,
    to,
    loading,
    error,
    realtimeStatus,
    setFrom,
    setTo,
    clearFilters,
    refresh,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  };
}

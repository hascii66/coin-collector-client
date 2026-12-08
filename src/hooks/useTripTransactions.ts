import { useCallback, useEffect, useState } from "react";
import type { TripRealtimeStatus } from "../services/tripRealtime";
import { tripService } from "../services/tripService";
import { isValidISODate } from "../utils/dateRange";
import { useTripRealtimeSync } from "./useTripRealtimeSync";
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
  const [items, setItems] = useState<TripTransaction[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const realtimeStatus = useTripRealtimeSync({
    tripId,
    enabled,
    cachePrefix: tripId
      ? `/api/v1/trips/${encodeURIComponent(tripId)}/transactions`
      : "",
    listenTransactions: true,
    onRefresh: refresh,
  });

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

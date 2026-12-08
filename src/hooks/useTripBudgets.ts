import { useCallback, useEffect, useState } from "react";
import { invalidateOfflineCache } from "../services/apiClient";
import { tripService } from "../services/tripService";
import type { TripBudget, UpsertTripBudgetRequest } from "../types/trip";

export interface TripBudgetsViewModel {
  items: TripBudget[];
  overall: TripBudget | null;
  categoryBudgets: TripBudget[];
  totalBudgeted: number;
  totalSpent: number;
  loading: boolean;
  saving: boolean;
  error: string | null;
  clearError: () => void;
  refresh: () => Promise<void>;
  invalidateAndRefresh: () => Promise<void>;
  createBudget: (input: UpsertTripBudgetRequest) => Promise<boolean>;
  updateBudget: (
    budgetId: string,
    input: UpsertTripBudgetRequest,
  ) => Promise<boolean>;
  deleteBudget: (budgetId: string) => Promise<boolean>;
}

export function useTripBudgets(
  tripId: string | null,
  isOwner = false,
  isEnded = false,
  enabled = true,
  onMutated?: () => void,
): TripBudgetsViewModel {
  const [items, setItems] = useState<TripBudget[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled || !tripId) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await tripService.listTripBudgets(tripId);
      setItems(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load trip budgets",
      );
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
      `/api/v1/trips/${encodeURIComponent(tripId)}/budgets`,
    );
    await refresh();
  }, [tripId, refresh]);

  const guardWritable = (): boolean => {
    if (!tripId) return false;
    if (!isOwner) {
      setError("Only trip owner can manage trip budgets");
      return false;
    }
    if (isEnded) {
      setError("This trip has ended");
      return false;
    }
    return true;
  };

  const createBudget = useCallback(
    async (input: UpsertTripBudgetRequest): Promise<boolean> => {
      if (!guardWritable() || !tripId) return false;
      setSaving(true);
      setError(null);
      try {
        await tripService.createTripBudget(tripId, input);
        await refresh();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to create trip budget",
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [tripId, isOwner, isEnded, refresh, onMutated],
  );

  const updateBudget = useCallback(
    async (
      budgetId: string,
      input: UpsertTripBudgetRequest,
    ): Promise<boolean> => {
      if (!guardWritable() || !tripId) return false;
      setSaving(true);
      setError(null);
      try {
        await tripService.updateTripBudget(tripId, budgetId, input);
        await refresh();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to update trip budget",
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [tripId, isOwner, isEnded, refresh, onMutated],
  );

  const deleteBudget = useCallback(
    async (budgetId: string): Promise<boolean> => {
      if (!guardWritable() || !tripId) return false;
      setSaving(true);
      setError(null);
      try {
        await tripService.deleteTripBudget(tripId, budgetId);
        await refresh();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to delete trip budget",
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [tripId, isOwner, isEnded, refresh, onMutated],
  );

  const overall = items.find((b) => !b.category_id) ?? null;
  const categoryBudgets = items.filter((b) => Boolean(b.category_id));
  const totalBudgeted =
    overall !== null
      ? overall.budget
      : categoryBudgets.reduce((sum, b) => sum + b.budget, 0);
  const totalSpent =
    overall !== null
      ? overall.spent_base
      : categoryBudgets.reduce((sum, b) => sum + b.spent_base, 0);

  return {
    items,
    overall,
    categoryBudgets,
    totalBudgeted,
    totalSpent,
    loading,
    saving,
    error,
    clearError: () => setError(null),
    refresh,
    invalidateAndRefresh,
    createBudget,
    updateBudget,
    deleteBudget,
  };
}

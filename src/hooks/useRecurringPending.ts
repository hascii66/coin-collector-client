import { useCallback, useEffect, useState } from "react";
import { recurringService } from "../services/recurringService";
import { clearRecurringPreviewCache } from "./useRecurringPreview";
import type { PendingRecurringItemDTO } from "../types/recurring";

export interface RecurringPendingViewModel {
  pendingCount: number;
  items: PendingRecurringItemDTO[];
  loading: boolean;
  busyKey: string | null;
  error: string | null;
  sheetOpen: boolean;
  openSheet: () => void;
  closeSheet: () => void;
  syncExternalCount: (count: number) => void;
  refresh: () => Promise<void>;
  confirmOne: (item: PendingRecurringItemDTO) => Promise<boolean>;
  skipOne: (item: PendingRecurringItemDTO) => Promise<boolean>;
  snoozeOne: (item: PendingRecurringItemDTO, days: number) => Promise<boolean>;
  confirmAll: () => Promise<void>;
  skipAll: () => Promise<void>;
}

export function pendingItemKey(
  item: Pick<PendingRecurringItemDTO, "rule_id" | "occurrence_date">,
): string {
  return `${item.rule_id}:${item.occurrence_date}`;
}

export function useRecurringPending(
  enabled: boolean,
  initialCount = 0,
  onMutated?: () => void,
): RecurringPendingViewModel {
  const [pendingCount, setPendingCount] = useState(initialCount);
  const [items, setItems] = useState<PendingRecurringItemDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const syncExternalCount = useCallback((count: number) => {
    const safe = Math.max(0, Math.trunc(count || 0));
    setPendingCount(safe);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setPendingCount(0);
      setItems([]);
      setSheetOpen(false);
    }
  }, [enabled]);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      const res = await recurringService.listPending();
      const list = Array.isArray(res?.items) ? res.items : [];
      setItems(list);
      setPendingCount(Number(res?.pending_recurring_count ?? list.length));
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Failed to load pending recurring entries",
      );
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const openSheet = useCallback(() => {
    setSheetOpen(true);
    void refresh();
  }, [refresh]);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
  }, []);

  const removeLocally = useCallback((key: string) => {
    setItems((prev) => prev.filter((it) => pendingItemKey(it) !== key));
    setPendingCount((c) => Math.max(0, c - 1));
  }, []);

  const confirmOne = useCallback(
    async (item: PendingRecurringItemDTO): Promise<boolean> => {
      const key = pendingItemKey(item);
      setBusyKey(key);
      setError(null);
      try {
        await recurringService.confirm(item.rule_id, item.occurrence_date);
        removeLocally(key);
        clearRecurringPreviewCache();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "Failed to confirm recurring occurrence",
        );
        return false;
      } finally {
        setBusyKey(null);
      }
    },
    [onMutated, removeLocally],
  );

  const skipOne = useCallback(
    async (item: PendingRecurringItemDTO): Promise<boolean> => {
      const key = pendingItemKey(item);
      setBusyKey(key);
      setError(null);
      try {
        await recurringService.skip(item.rule_id, item.occurrence_date);
        removeLocally(key);
        clearRecurringPreviewCache();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "Failed to skip recurring occurrence",
        );
        return false;
      } finally {
        setBusyKey(null);
      }
    },
    [onMutated, removeLocally],
  );

  const snoozeOne = useCallback(
    async (item: PendingRecurringItemDTO, days: number): Promise<boolean> => {
      const key = pendingItemKey(item);
      setBusyKey(key);
      setError(null);
      try {
        await recurringService.snooze(item.rule_id, item.occurrence_date, days);
        removeLocally(key);
        clearRecurringPreviewCache();
        onMutated?.();
        return true;
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "Failed to snooze recurring occurrence",
        );
        return false;
      } finally {
        setBusyKey(null);
      }
    },
    [onMutated, removeLocally],
  );

  const confirmAll = useCallback(async () => {
    if (items.length === 0) return;
    setBusyKey("bulk:confirm");
    setError(null);
    const snapshot = [...items];
    try {
      for (const item of snapshot) {
        await recurringService.confirm(item.rule_id, item.occurrence_date);
        removeLocally(pendingItemKey(item));
      }
      clearRecurringPreviewCache();
      onMutated?.();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Failed to confirm all recurring occurrences",
      );
    } finally {
      setBusyKey(null);
    }
  }, [items, onMutated, removeLocally]);

  const skipAll = useCallback(async () => {
    if (items.length === 0) return;
    setBusyKey("bulk:skip");
    setError(null);
    const snapshot = [...items];
    try {
      for (const item of snapshot) {
        await recurringService.skip(item.rule_id, item.occurrence_date);
        removeLocally(pendingItemKey(item));
      }
      clearRecurringPreviewCache();
      onMutated?.();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Failed to skip all recurring occurrences",
      );
    } finally {
      setBusyKey(null);
    }
  }, [items, onMutated, removeLocally]);

  return {
    pendingCount,
    items,
    loading,
    busyKey,
    error,
    sheetOpen,
    openSheet,
    closeSheet,
    syncExternalCount,
    refresh,
    confirmOne,
    skipOne,
    snoozeOne,
    confirmAll,
    skipAll,
  };
}

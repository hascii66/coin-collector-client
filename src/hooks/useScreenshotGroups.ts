import { useCallback, useEffect, useState } from "react";
import {
  screenshotGroupService,
  type ScreenshotGroupMeta,
} from "../services/screenshotGroupService";
import { transactionService } from "../services/transactionService";
import type { TransactionDTO } from "../types/transaction";

export type ScreenshotGroupReconciliation =
  | "reconciled"
  | "mismatch"
  | "unknown";

export interface ScreenshotGroupDetailState {
  items: TransactionDTO[];
  totalAmount: number;
  expectedTotal: number | null;
  expectedCount: number | null;
  status: ScreenshotGroupReconciliation;
  loading: boolean;
}

export function computeGroupReconciliation(
  actualTotal: number,
  actualCount: number,
  meta: ScreenshotGroupMeta | null,
): ScreenshotGroupReconciliation {
  if (!meta) return "unknown";
  const totalMatches = Math.abs(actualTotal - meta.summary_total) < 0.01;
  const countMatches = actualCount === meta.transaction_count;
  return totalMatches && countMatches ? "reconciled" : "mismatch";
}

export function useScreenshotGroupDetail(
  groupId: string | null | undefined,
): ScreenshotGroupDetailState {
  const [state, setState] = useState<ScreenshotGroupDetailState>({
    items: [],
    totalAmount: 0,
    expectedTotal: null,
    expectedCount: null,
    status: "unknown",
    loading: false,
  });

  useEffect(() => {
    const key = (groupId ?? "").trim();
    if (!key) {
      setState({
        items: [],
        totalAmount: 0,
        expectedTotal: null,
        expectedCount: null,
        status: "unknown",
        loading: false,
      });
      return;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true }));

    void (async () => {
      try {
        const [meta, res] = await Promise.all([
          screenshotGroupService.getById(key),
          transactionService.getByGroup(key),
        ]);
        if (cancelled) return;
        const items = res.items ?? [];
        const totalAmount = Number(res.total_amount ?? 0);
        setState({
          items,
          totalAmount,
          expectedTotal: meta ? meta.summary_total : null,
          expectedCount: meta ? meta.transaction_count : null,
          status: computeGroupReconciliation(totalAmount, items.length, meta),
          loading: false,
        });
      } catch {
        if (cancelled) return;
        const meta = await screenshotGroupService
          .getById(key)
          .catch(() => null);
        if (cancelled) return;
        setState({
          items: [],
          totalAmount: 0,
          expectedTotal: meta ? meta.summary_total : null,
          expectedCount: meta ? meta.transaction_count : null,
          status: meta ? "mismatch" : "unknown",
          loading: false,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [groupId]);

  return state;
}

export interface DeleteGroupResult {
  deleted: number;
  blocked: boolean;
  error?: string;
}

export interface ScreenshotGroupsViewModel {
  groups: ScreenshotGroupMeta[];
  loading: boolean;
  deletingGroupId: string | null;
  error: string | null;
  refresh: () => Promise<void>;
  deleteGroup: (
    groupId: string,
    tripBlockedMessage?: string,
  ) => Promise<DeleteGroupResult>;
  clearError: () => void;
}

export function useScreenshotGroups(
  onDeleted?: () => void | Promise<void>,
): ScreenshotGroupsViewModel {
  const [groups, setGroups] = useState<ScreenshotGroupMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const list = await screenshotGroupService.list();
      setGroups(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const deleteGroup = useCallback(
    async (
      groupId: string,
      tripBlockedMessage = "Part of a trip — delete from the trip",
    ): Promise<DeleteGroupResult> => {
      const key = groupId.trim();
      if (!key) return { deleted: 0, blocked: false };
      setDeletingGroupId(key);
      setError(null);
      try {
        let siblings: TransactionDTO[] = [];
        try {
          const res = await transactionService.getByGroup(key);
          siblings = res.items ?? [];
        } catch {
          // Group may already be empty server-side; clean local metadata.
          await screenshotGroupService.remove(key);
          await refresh();
          return { deleted: 0, blocked: false };
        }

        if (siblings.some((tx) => Boolean(tx.trip_transaction_id))) {
          setError(tripBlockedMessage);
          return { deleted: 0, blocked: true, error: tripBlockedMessage };
        }

        let deleted = 0;
        for (const tx of siblings) {
          await transactionService.remove(tx.id);
          deleted += 1;
        }
        await screenshotGroupService.remove(key);
        await refresh();
        if (deleted > 0) await onDeleted?.();
        return { deleted, blocked: false };
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to delete group";
        setError(msg);
        return { deleted: 0, blocked: false, error: msg };
      } finally {
        setDeletingGroupId(null);
      }
    },
    [onDeleted, refresh],
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    groups,
    loading,
    deletingGroupId,
    error,
    refresh,
    deleteGroup,
    clearError,
  };
}
